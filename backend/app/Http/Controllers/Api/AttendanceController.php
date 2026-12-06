<?php

namespace App\Http\Controllers\Api;

use App\Enums\OjtStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Attendance\ManualAttendanceRequest;
use App\Http\Requests\Attendance\OfflineAttendanceSyncRequest;
use App\Http\Requests\Attendance\QRAttendanceRequest;
use App\Http\Requests\Attendance\UpdateAttendanceRequest;
use App\Http\Resources\AttendanceResource;
use App\Models\Attendance;
use App\Models\StudentOjt;
use App\Models\User;
use App\Services\QrCodeTokenService;
use App\Services\TimeService;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AttendanceController extends Controller {
  protected TimeService $timeService;

  public function __construct(TimeService $timeService) {
    $this->timeService = $timeService;
  }

  /**
   * Get today's attendance record for authenticated user.
   */
  public function today(Request $request): JsonResponse {
    $now = Carbon::now(TimeService::TIMEZONE);

    $user = $request->user();
    $ojt = $this->getOngoingOjt($user);
    $ojt->load('office');

    if (!$this->timeService->isAttendanceDateAvailable($now, $ojt->office)) {
      return response()->json([
        'message' => 'Attendance is not available on this date.',
      ], 400);
    }

    $today = $now->toDateString();

    $attendance = Attendance::query()
      ->where('student_id', $user->id)
      ->whereDate('date', $today)
      ->first();

    if ($attendance) {
      $attendance->load(['ojt.student.studentDetail', 'ojt.supervisor.supervisorDetail', 'ojt.office', 'ojt.ojt']);
    }

    return response()->json($attendance ? AttendanceResource::make($attendance) : null);
  }


  /**
   * Submit QR code attendance for student.
   */
  public function submitQr(
    QRAttendanceRequest $request,
    QrCodeTokenService $qrTokenService
  ): JsonResponse {
    $user = $request->user();

    if ($user->role !== UserRole::STUDENT) {
      return response()->json([
        'message' => 'Unauthorized. Only students can scan QR code.',
      ], 403);
    }

    $qrPayload = $request->validated()['qrPayload'];

    $parts = explode(':', $qrPayload, 2);

    if (count($parts) !== 2) {
      throw ValidationException::withMessages([
        'qrPayload' => ['Invalid QR code format.'],
      ]);
    }

    $officeId = (int) $parts[0];

    if (!$qrTokenService->verify($officeId, $qrPayload)) {
      throw ValidationException::withMessages([
        'qrPayload' => ['QR code is invalid or has expired. Please scan a fresh QR code.'],
      ]);
    }

    $ojt = $this->getOngoingOjt($user);

    if ((int) $ojt->office_id !== $officeId) {
      throw ValidationException::withMessages([
        'qrPayload' => ['This QR code belongs to a different office.'],
      ]);
    }

    return DB::transaction(function () use ($user, $ojt) {
      User::whereKey($user->id)->lockForUpdate()->firstOrFail();

      $today = Carbon::now(TimeService::TIMEZONE)->toDateString();

      $attendance = Attendance::where('student_id', $user->id)
        ->whereDate('date', $today)
        ->lockForUpdate()
        ->first();

      if (!$attendance) {
        $attendance = new Attendance([
          'student_id' => $user->id,
          'date' => $today,
        ]);
      }

      $attendance->ojt_id = $ojt->id;
      $wasManualAttendanceOverridden = false;

      $manualSlot = collect([
        'afternoon_out',
        'afternoon_in',
        'morning_out',
        'morning_in',
      ])->first(fn(string $slot): bool =>
          $attendance->$slot !== null && !$attendance->{$slot . '_verified'}
        );

      // QR is the source of truth for the latest unverified manual slot.
      if ($manualSlot) {
        $attendance->$manualSlot = null;
        $attendance->{$manualSlot . '_verified'} = false;

        $this->timeService->logNextSlot($attendance, null, true, match ($manualSlot) {
          'morning_in' => 'morningIn',
          'morning_out' => 'morningOut',
          'afternoon_in' => 'afternoonIn',
          'afternoon_out' => 'afternoonOut',
        });

        $wasManualAttendanceOverridden = true;
      } else {
        $this->timeService->logNextSlot($attendance, null, true);
      }

      $attendance->save();
      $attendance->load(['ojt.student.studentDetail', 'ojt.supervisor.supervisorDetail', 'ojt.office', 'ojt.ojt']);

      $response = AttendanceResource::make($attendance)->resolve();

      if ($wasManualAttendanceOverridden) {
        $response['message'] = 'Manual attendance was overridden with the QR attendance time and verified.';
      }

      return response()->json($response);
    });
  }

  /**
   * Submit or update manual attendance for today using the requested slot and derived OJT.
   */
  public function submitManual(ManualAttendanceRequest $request): JsonResponse {
    $user = $request->user();

    return DB::transaction(function () use ($user, $request) {
      // Serialize concurrent log requests for this student.
      User::whereKey($user->id)->lockForUpdate()->firstOrFail();

      $ojt = $this->getOngoingOjt($user);
      $today = Carbon::now(TimeService::TIMEZONE)->toDateString();

      $attendance = Attendance::where('student_id', $user->id)
        ->whereDate('date', $today)
        ->lockForUpdate()
        ->first();

      if (!$attendance) {
        $attendance = new Attendance([
          'student_id' => $user->id,
          'date' => $today,
        ]);
      }

      $attendance->ojt_id = $ojt->id;

      // Log exactly the next available slot using server time.
      $this->timeService->logNextSlot(
        $attendance,
        null,
        false,
        $request->validated()['slot'] ?? null
      );

      $attendance->save();

      $attendance->load(['ojt.student.studentDetail', 'ojt.supervisor.supervisorDetail', 'ojt.office', 'ojt.ojt']);

      return response()->json(AttendanceResource::make($attendance));
    });
  }

  public function syncOffline(OfflineAttendanceSyncRequest $request): JsonResponse {
    $user = $request->user();
    $data = $request->validated();

    try {
      return DB::transaction(function () use ($user, $data) {
        // Serialize attendance sync requests for this student.
        User::whereKey($user->id)
          ->lockForUpdate()
          ->firstOrFail();

        // Check whether this local record was already synchronized.
        $existingSync = DB::table('attendance_syncs')
          ->where('local_id', $data['localId'])
          ->first();

        if ($existingSync) {
          if ((int) $existingSync->student_id !== (int) $user->id) {
            abort(409, 'This attendance sync identifier has already been used.');
          }

          $attendance = Attendance::with('ojt.office')
            ->findOrFail($existingSync->attendance_id);

          return response()->json([
            'localId' => $data['localId'],
            'status' => 'already_synced',
            'attendance' => AttendanceResource::make($attendance),
          ]);
        }

        // Verify that the OJT belongs to the authenticated student.
        $ojt = StudentOjt::where('id', $data['ojtId'])
          ->where('student_id', $user->id)
          ->with('office')
          ->first();

        if (!$ojt) {
          throw ValidationException::withMessages([
            'ojtId' => ['Invalid OJT assignment.'],
          ]);
        }

        $date = Carbon::createFromFormat(
          '!Y-m-d',
          $data['date'],
          TimeService::TIMEZONE
        );

        if ($date->isFuture()) {
          throw ValidationException::withMessages([
            'date' => ['Future attendance dates are not allowed.'],
          ]);
        }

        $minimumDate = now(TimeService::TIMEZONE)
          ->startOfDay()
          ->subDays(config('ojt.offline_attendance_days', 7));

        if ($date->lt($minimumDate)) {
          throw ValidationException::withMessages([
            'date' => [
              'Offline attendance can only be synchronized within the allowed submission period.',
            ],
          ]);
        }

        // Check whether attendance was allowed on this date.
        if (!$this->timeService->isAttendanceDateAvailable($date, $ojt->office)) {
          throw ValidationException::withMessages([
            'date' => ['Attendance is not allowed on this date.'],
          ]);
        }

        $this->timeService->validateOfflineSlots(
          $data['slots'],
          $date,
          $ojt->office
        );

        // Lock the existing attendance record to prevent concurrent updates.
        $attendance = Attendance::where('student_id', $user->id)
          ->whereDate('date', $data['date'])
          ->lockForUpdate()
          ->first();

        if (
          $attendance &&
          (int) $attendance->ojt_id !== (int) $ojt->id
        ) {
          throw ValidationException::withMessages([
            'ojtId' => [
              'The existing attendance record belongs to a different OJT assignment.',
            ],
          ]);
        }

        if (!$attendance) {
          $attendance = new Attendance();
          $attendance->student_id = $user->id;
          $attendance->ojt_id = $ojt->id;
          $attendance->date = $data['date'];
        }

        $slotMapping = [
          'morningIn' => 'morning_in',
          'morningOut' => 'morning_out',
          'afternoonIn' => 'afternoon_in',
          'afternoonOut' => 'afternoon_out',
        ];

        foreach ($slotMapping as $requestSlot => $databaseSlot) {
          $submittedTime = $data['slots'][$requestSlot] ?? null;

          if ($submittedTime === null) {
            continue;
          }

          // Preserve verified values; allow corrections only for unverified slots.
          if ($attendance->$databaseSlot !== null) {
            $existingTime = Carbon::parse($attendance->$databaseSlot)
              ->format('H:i:s');

            $submittedTime = Carbon::parse($submittedTime)
              ->format('H:i:s');

            if ($existingTime !== $submittedTime) {
              if ($attendance->{$databaseSlot . '_verified'}) {
                throw ValidationException::withMessages([
                  "slots.$requestSlot" => [
                    'Verified attendance slots cannot be edited.',
                  ],
                ]);
              }

              // Offline corrections may update an existing unverified slot.
              $attendance->$databaseSlot = $submittedTime;
              $attendance->{$databaseSlot . '_verified'} = false;
              continue;
            }

            // Matching values are safe to resubmit during retry.
            continue;
          }

          // Offline attendance always requires supervisor approval.
          $attendance->$databaseSlot = $submittedTime;
          $attendance->{$databaseSlot . '_verified'} = false;
        }

        $attendance->loadMissing('ojt.office');

        $this->timeService->validateMergedAttendance($attendance);

        $attendance->save();

        // Record the successful synchronization.
        DB::table('attendance_syncs')->insert([
          'local_id' => $data['localId'],
          'attendance_id' => $attendance->id,
          'student_id' => $user->id,
          'payload_hash' => hash('sha256', json_encode($data['slots'])),
          'created_at' => now(),
          'updated_at' => now(),
          'device_recorded_at' => Carbon::parse(
            $data['deviceRecordedAt']
          )->utc(),

          'server_received_at' => now(),
        ]);

        $attendance->load([
          'ojt.student.studentDetail',
          'ojt.supervisor.supervisorDetail',
          'ojt.office',
          'ojt.ojt',
        ]);

        return response()->json([
          'localId' => $data['localId'],
          'status' => 'synced',
          'attendance' => AttendanceResource::make($attendance),
        ]);
      });
    } catch (QueryException $exception) {
      $sqlState = $exception->errorInfo[0] ?? null;
      $driverCode = $exception->errorInfo[1] ?? null;

      if (
        $sqlState === '23000' &&
        in_array((int) $driverCode, [1062, 19], true)
      ) {
        throw ValidationException::withMessages([
          'attendance' => [
            'This attendance record was already created or synchronized. Please refresh your attendance records.',
          ],
        ]);
      }

      throw $exception;
    }
  }

  /**
   * Get list of all attendance records for authenticated user or supervisor's trainees.
   */
  public function index(Request $request): JsonResponse {
    $user = $request->user();

    $query = Attendance::with(['ojt.student.studentDetail', 'ojt.supervisor.supervisorDetail', 'ojt.office', 'ojt.ojt']);

    if ($user->role === UserRole::SUPERVISOR) {
      $studentId = $request->query('student_id');

      $query->whereHas('ojt', function ($q) use ($user) {
        $q->whereHas('supervisor', fn($supervisor) => $supervisor->whereKey($user->id));
      });

      if ($studentId) {
        $query->where('student_id', $studentId);
      }
    } else {
      $query->where('student_id', $user->id);
    }

    $records = $query->where(function ($q) {
      $q->whereNotNull('morning_in')
        ->orWhereNotNull('morning_out')
        ->orWhereNotNull('afternoon_in')
        ->orWhereNotNull('afternoon_out');
    })
      ->orderBy('date', 'desc')
      ->get();

    return response()->json(
      AttendanceResource::collection($records)
    );
  }

  /**
   * Get specific attendance record by ID.
   */
  public function show(Request $request, int $id): JsonResponse {
    $user = $request->user();

    $query = Attendance::with(['ojt.student.studentDetail', 'ojt.supervisor.supervisorDetail', 'ojt.office', 'ojt.ojt'])
      ->where('id', $id);

    if ($user->role === UserRole::SUPERVISOR) {
      $query->whereHas('ojt', function ($q) use ($user) {
        $q->whereHas('supervisor', fn($supervisor) => $supervisor->whereKey($user->id));
      });
    } else {
      $query->where('student_id', $user->id);
    }

    $attendance = $query->first();

    if (!$attendance) {
      return response()->json([
        'message' => 'Attendance record not found.',
      ], 404);
    }

    return response()->json(
      AttendanceResource::make($attendance)
    );
  }

  /**
   * Update unverified attendance times for the authenticated student.
   */
  public function update(UpdateAttendanceRequest $request, int $id): JsonResponse {
    $user = $request->user();
    $data = $request->validated();

    return DB::transaction(function () use ($user, $id, $data) {
      $attendance = Attendance::query()
        ->whereKey($id)
        ->where('student_id', $user->id)
        ->with('ojt.office')
        ->lockForUpdate()
        ->first();

      if (!$attendance) {
        return response()->json([
          'message' => 'Attendance record not found.',
        ], 404);
      }

      if (!$this->timeService->isAttendanceDateAvailable($attendance->date, $attendance->ojt?->office)) {
        throw ValidationException::withMessages([
          'date' => ['Attendance is not allowed on this date.'],
        ]);
      }

      $slotMapping = [
        'morningIn' => 'morning_in',
        'morningOut' => 'morning_out',
        'afternoonIn' => 'afternoon_in',
        'afternoonOut' => 'afternoon_out',
      ];

      foreach ($slotMapping as $requestSlot => $databaseSlot) {
        if (!array_key_exists($requestSlot, $data)) {
          continue;
        }

        $submittedTime = $data[$requestSlot] === null
          ? null
          : Carbon::createFromFormat(
            strlen($data[$requestSlot]) === 8 ? '!H:i:s' : '!H:i',
            $data[$requestSlot],
            TimeService::TIMEZONE
          )->format('H:i:s');

        $currentTime = $attendance->{$databaseSlot}?->format('H:i:s');

        if ($attendance->{$databaseSlot . '_verified'}) {
          if ($submittedTime !== $currentTime) {
            throw ValidationException::withMessages([
              $requestSlot => ['Verified attendance slots cannot be edited.'],
            ]);
          }

          continue;
        }

        $attendance->{$databaseSlot} = $submittedTime;
      }

      $this->timeService->validateMergedAttendance($attendance);
      $attendance->save();

      $attendance->load([
        'ojt.student.studentDetail',
        'ojt.supervisor.supervisorDetail',
        'ojt.office',
        'ojt.ojt',
      ]);

      return response()->json(AttendanceResource::make($attendance));
    });
  }

  /**
   * Supervisor manual approval of unverified attendance slots.
   */
  public function approve(Request $request, int $id): JsonResponse {
    $user = $request->user();

    if ($user->role !== UserRole::SUPERVISOR) {
      return response()->json([
        'message' => 'Unauthorized. Only supervisors can approve attendance.',
      ], 403);
    }

    $attendance = Attendance::with(['ojt.student.studentDetail', 'ojt.supervisor.supervisorDetail', 'ojt.office', 'ojt.ojt'])
      ->where('id', $id)
      ->whereHas('ojt', function ($q) use ($user) {
        $q->whereHas('supervisor', fn($supervisor) => $supervisor->whereKey($user->id));
      })
      ->first();

    if (!$attendance) {
      return response()->json([
        'message' => 'Attendance record not found.',
      ], 404);
    }

    $slot = $request->input('slot');
    $validSlots = ['morning_in', 'morning_out', 'afternoon_in', 'afternoon_out'];

    if ($slot && in_array($slot, $validSlots)) {
      if (!$attendance->$slot) {
        return response()->json([
          'message' => 'Cannot toggle approval for a slot without a logged time.',
        ], 400);
      }

      $field = $slot . '_verified';
      $attendance->$field = !$attendance->$field;
    } else {
      $isApproved = $attendance->is_fully_approved;
      $attendance->morning_in_verified = !$isApproved;
      $attendance->morning_out_verified = !$isApproved;
      $attendance->afternoon_in_verified = !$isApproved;
      $attendance->afternoon_out_verified = !$isApproved;
    }

    $attendance->save();

    return response()->json(
      AttendanceResource::make($attendance)
    );
  }

  /**
   * Generate QR token for supervisor's office.
   */
  public function supervisorQr(Request $request, QrCodeTokenService $qrTokenService): JsonResponse {
    $user = $request->user();

    if ($user->role !== UserRole::SUPERVISOR) {
      return response()->json([
        'message' => 'Unauthorized. Only supervisors can access QR code.',
      ], 403);
    }

    $user->load('supervisorDetail.office');
    $office = $user->supervisorDetail?->office;

    if (!$office) {
      throw ValidationException::withMessages([
        'office' => ['Supervisor is not assigned to any office.'],
      ]);
    }

    $token = $qrTokenService->generate($office->id);

    return response()->json([
      'token' => $token,
      'officeName' => $office->name,
    ]);
  }

  /**
   * Helper to derive the latest ongoing OJT record for the student.
   */
  protected function getOngoingOjt(User $user): StudentOjt {
    $ojt = StudentOjt::where('student_id', $user->id)
      ->where('status', OjtStatus::ONGOING)
      ->latest()
      ->first();

    if (!$ojt) {
      $ojt = StudentOjt::where('student_id', $user->id)
        ->latest()
        ->first();
    }

    if (!$ojt) {
      throw ValidationException::withMessages([
        'ojt' => ['Student is not assigned to any OJT record.'],
      ]);
    }

    return $ojt;
  }
}
