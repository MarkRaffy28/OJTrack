<?php

namespace App\Services;

use App\Constants\AttendanceConstants;
use App\Models\Attendance;
use App\Models\Office;
use App\Models\Setting;
use App\Models\StudentOjt;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class TimeService {
  public const TIMEZONE = AttendanceConstants::TIMEZONE; // GMT+8

  /**
   * Determine the status of one attendance session for an OJT assignment.
   */
  public function getAttendanceStatus(
    int $ojtId,
    string $session,
    ?\DateTimeInterface $date = null
  ): string {
    $validSessions = ['morning_in', 'morning_out', 'afternoon_in', 'afternoon_out'];

    if (!in_array($session, $validSessions, true)) {
      throw new InvalidArgumentException('Invalid attendance session.');
    }

    $now = Carbon::now(self::TIMEZONE);

    $dateKey = $date
      ? Carbon::instance($date)->setTimezone(self::TIMEZONE)->toDateString()
      : $now->toDateString();

    $targetDate = Carbon::parse($dateKey, self::TIMEZONE);

    $ojt = StudentOjt::query()
      ->with('office')
      ->find($ojtId);

    $office = $ojt?->office;

    $attendance = $ojt?->attendances()
      ->whereDate('date', $dateKey)
      ->first();

    $schedule = function (string $field, string $fallback) use ($office, $targetDate): Carbon {
      $time = data_get($office, $field) ?: $fallback;

      return $targetDate->copy()->setTimeFromTimeString(
        Carbon::parse((string) $time, self::TIMEZONE)->format('H:i:s')
      );
    };

    $morningIn = $schedule('morning_in', AttendanceConstants::DEFAULT_MORNING_IN_TIME);
    $afternoonIn = $schedule('afternoon_in', AttendanceConstants::DEFAULT_AFTERNOON_IN_TIME);
    $afternoonOut = $schedule('afternoon_out', AttendanceConstants::DEFAULT_AFTERNOON_OUT_TIME);
    $cutoff = $schedule('overtime_cutoff', AttendanceConstants::DEFAULT_OVERTIME_CUTOFF_TIME);
    $graceMinutes = max(0, (int) ($office?->overtime_minutes ?? 15));

    $parseAttendanceTime = function (mixed $time) use ($targetDate): ?Carbon {
      if (!$time) {
        return null;
      }

      return $targetDate->copy()->setTimeFromTimeString(
        Carbon::parse((string) $time, self::TIMEZONE)->format('H:i:s')
      );
    };

    $timeInSession = in_array($session, ['morning_in', 'afternoon_in'], true);

    $inSession = $session === 'morning_in' || $session === 'morning_out'
      ? 'morning_in'
      : 'afternoon_in';

    $outSession = $session === 'morning_in' || $session === 'morning_out'
      ? 'morning_out'
      : 'afternoon_out';

    $verifiedField = $session . '_verified';

    $loggedTime = $attendance?->{$session};
    $timeIn = $parseAttendanceTime($attendance?->{$inSession});
    $timeOut = $parseAttendanceTime($attendance?->{$outSession});

    $isPastDay = $dateKey < $now->toDateString();
    $isOpen = !$isPastDay && $now->lessThanOrEqualTo($cutoff);

    if (!$timeIn) {
      return $isOpen ? 'notStarted' : 'absent';
    }

    if (!$timeInSession && !$timeOut) {
      return $isOpen ? 'inProgress' : 'incomplete';
    }

    if (!(bool) $attendance->{$verifiedField}) {
      return 'pending';
    }

    if ($timeInSession) {
      $scheduledIn = $session === 'morning_in' ? $morningIn : $afternoonIn;

      if ($loggedTime && $parseAttendanceTime($loggedTime)?->greaterThan($scheduledIn->copy()->addMinutes($graceMinutes))) {
        return 'late';
      }
    }

    if ($session === 'afternoon_out' && $timeOut?->greaterThan($afternoonOut)) {
      return 'overtime';
    }

    return 'verified';
  }

  /**
   * Calculate duration in hours between two time strings (HH:MM or HH:MM:SS).
   */
  public function calculateSessionHours(mixed $timeIn, mixed $timeOut): float {
    if (!$timeIn || !$timeOut) {
      return 0.0;
    }

    try {
      $start = Carbon::parse($timeIn, self::TIMEZONE);
      $end = Carbon::parse($timeOut, self::TIMEZONE);

      if ($end->lessThan($start)) {
        return 0.0;
      }

      return round($end->diffInMinutes($start) / 60.0, 2);
    } catch (\Exception $e) {
      return 0.0;
    }
  }

  /**
   * Calculate total rendered hours for a single attendance record.
   */
  public function calculateDailyHours(Attendance $attendance): float {
    $morningHours = $this->calculateSessionHours(
      $attendance->morning_in,
      $attendance->morning_out
    );

    $afternoonHours = $this->calculateSessionHours(
      $attendance->afternoon_in,
      $attendance->afternoon_out
    );

    return round($morningHours + $afternoonHours, 2);
  }

  /**
   * Determine and log the next available attendance slot based on current GMT+8 time and constraints:
   * - morning in:    >= office->morning_in (falls back to 08:00 if not set)
   * - morning out:   >= morning_in + 1 min, < 13:00
   * - afternoon in:  > 12:00, <= the office overtime cutoff
   * - afternoon out: >= afternoon_in + 1 min, <= the office overtime cutoff
   * - overall window: office->morning_in (or 08:00) – the office overtime cutoff
   */
  public function logNextSlot(
    Attendance $attendance,
    ?Carbon $now = null,
    bool $isVerified = false,
    ?string $requestedSlot = null
  ): Attendance {
    $now = ($now ?? Carbon::now(self::TIMEZONE))->setTimezone(self::TIMEZONE);

    $attendance->loadMissing('ojt.office');
    $office = $attendance->ojt?->office;

    if (!$this->isAttendanceDateAvailable($now, $office)) {
      throw ValidationException::withMessages([
        'attendance' => ['Attendance logging is not allowed on this date. Please contact an administrator if this is unexpected.'],
      ]);
    }

    $timeString = $now->format('H:i:s');

    $defaultMorningIn = Carbon::today(self::TIMEZONE)->setTime(
      AttendanceConstants::DEFAULT_MORNING_IN_HOUR,
      AttendanceConstants::DEFAULT_MORNING_IN_MINUTE,
      0
    );

    $twelvePm = Carbon::today(self::TIMEZONE)->setTime(12, 0, 0);

    // Resolve office schedule (always eager-loaded via Attendance::getWith)
    $office = $attendance->ojt?->office;

    // Earliest allowed check-in: office morning_in if set, otherwise 08:00
    $earliestMorningIn = ($office?->morning_in)
      ? Carbon::today(self::TIMEZONE)->setTimeFromTimeString(
        Carbon::parse($office->morning_in)->format('H:i:s')
      )
      : $defaultMorningIn;

    // Keep 5:30 PM as the fallback for offices created before the setting existed.
    $overtimeCutoff = $office?->overtime_cutoff
      ? Carbon::today(self::TIMEZONE)->setTimeFromTimeString(
        Carbon::parse($office->overtime_cutoff)->format('H:i:s')
      )
      : Carbon::today(self::TIMEZONE)->setTime(
        AttendanceConstants::DEFAULT_AFTERNOON_OUT_HOUR,
        AttendanceConstants::DEFAULT_AFTERNOON_OUT_MINUTE,
        0
      );

    // Global window guard
    if ($now->lessThan($earliestMorningIn)) {
      throw ValidationException::withMessages([
        'attendance' => ['Attendance logging is only allowed from ' . $earliestMorningIn->format('g:i A') . '.'],
      ]);
    }

    if ($now->greaterThan($overtimeCutoff)) {
      throw ValidationException::withMessages([
        'attendance' => ['Attendance logging is only allowed until ' . $overtimeCutoff->format('g:i A') . '.'],
      ]);
    }

    // The manual client may explicitly select a session when a half-day
    // afternoon log or a late morning checkout is intended.
    if ($requestedSlot === 'morningIn') {
      if ($attendance->morning_in || !$now->lessThan($twelvePm)) {
        throw ValidationException::withMessages([
          'slot' => ['Morning check-in is not the next available slot.'],
        ]);
      }

      if ($now->lessThan($earliestMorningIn)) {
        throw ValidationException::withMessages([
          'morningIn' => ['Morning check-in is earlier than the office schedule.'],
        ]);
      }

      $attendance->morning_in = $timeString;

      if ($isVerified) {
        $attendance->morning_in_verified = true;
      }

      return $attendance;
    }

    if ($requestedSlot === 'morningOut') {
      $onePm = Carbon::today(self::TIMEZONE)->setTime(13, 0, 0);

      if (!$attendance->morning_in || $attendance->morning_out || !$now->lessThan($onePm)) {
        throw ValidationException::withMessages([
          'slot' => ['Morning check-out is not the next available slot.'],
        ]);
      }

      $morningInTime = Carbon::parse($attendance->morning_in, self::TIMEZONE);

      if ($now->lessThan($morningInTime->copy()->addMinute())) {
        throw ValidationException::withMessages([
          'morningOut' => ['Morning check-out must be at least 1 minute after morning check-in.'],
        ]);
      }

      $attendance->morning_out = $timeString;

      if ($isVerified) {
        $attendance->morning_out_verified = true;
      }

      return $attendance;
    }

    if ($requestedSlot === 'afternoonIn') {
      if ($attendance->afternoon_in || $now->lessThan($twelvePm)) {
        throw ValidationException::withMessages([
          'slot' => ['Afternoon check-in is not available at this time.'],
        ]);
      }

      $attendance->afternoon_in = $timeString;

      if ($isVerified) {
        $attendance->afternoon_in_verified = true;
      }

      return $attendance;
    }

    if ($requestedSlot === 'afternoonOut') {
      if (!$attendance->afternoon_in || $attendance->afternoon_out) {
        throw ValidationException::withMessages([
          'slot' => ['Afternoon check-out is not the next available slot.'],
        ]);
      }

      $afternoonInTime = Carbon::parse($attendance->afternoon_in, self::TIMEZONE);

      if ($now->lessThan($afternoonInTime->copy()->addMinute())) {
        throw ValidationException::withMessages([
          'afternoonOut' => ['Afternoon check-out must be at least 1 minute after afternoon check-in.'],
        ]);
      }

      $attendance->afternoon_out = $timeString;

      if ($isVerified) {
        $attendance->afternoon_out_verified = true;
      }

      return $attendance;
    }

    // Before 1:00 PM, fill the morning session when it is being logged.
    // At/after noon, a student may start an independent afternoon session
    // without having a morning checkout (for half-day attendance).
    if ($now->lessThan($twelvePm) && !$attendance->morning_in) {
      if ($now->lessThan($earliestMorningIn)) {
        $label = $office?->morning_in
          ? Carbon::parse($office->morning_in)->format('h:i A')
          : AttendanceConstants::DEFAULT_MORNING_IN_LABEL;

        throw ValidationException::withMessages([
          'morningIn' => ["Morning check-in is not allowed before the office schedule at {$label}."],
        ]);
      }

      $attendance->morning_in = $timeString;

      if ($isVerified) {
        $attendance->morning_in_verified = true;
      }

      return $attendance;
    }

    if ($now->lessThan($twelvePm) && $attendance->morning_in && !$attendance->morning_out) {
      $morningInTime = Carbon::parse($attendance->morning_in, self::TIMEZONE);

      if ($now->lessThan($morningInTime->copy()->addMinute())) {
        throw ValidationException::withMessages([
          'morningOut' => ['Morning check-out must be at least 1 minute after morning check-in.'],
        ]);
      }

      $attendance->morning_out = $timeString;

      if ($isVerified) {
        $attendance->morning_out_verified = true;
      }

      return $attendance;
    }

    // Afternoon slots (time >= 12:00)
    if (!$attendance->afternoon_in) {
      if ($now->lessThan($twelvePm)) {
        throw ValidationException::withMessages([
          'afternoonIn' => ['Afternoon check-in is only allowed after 12:00 PM.'],
        ]);
      }

      $attendance->afternoon_in = $timeString;

      if ($isVerified) {
        $attendance->afternoon_in_verified = true;
      }

      return $attendance;
    }

    if (!$attendance->afternoon_out) {
      // Enforce 1-minute gap from afternoon_in
      $afternoonInTime = Carbon::parse($attendance->afternoon_in, self::TIMEZONE);

      if ($now->lessThan($afternoonInTime->copy()->addMinute())) {
        throw ValidationException::withMessages([
          'afternoonOut' => ['Afternoon check-out must be at least 1 minute after afternoon check-in.'],
        ]);
      }

      $attendance->afternoon_out = $timeString;

      if ($isVerified) {
        $attendance->afternoon_out_verified = true;
      }

      return $attendance;
    }

    throw ValidationException::withMessages([
      'attendance' => ['All attendance slots for today have already been logged.'],
    ]);
  }

  /** Return whether attendance is available on this date. */
  public function isAttendanceDateAvailable(Carbon|string $date, ?Office $office = null): bool {
    $date = $date instanceof Carbon
      ? $date->copy()->setTimezone(self::TIMEZONE)
      : Carbon::parse($date, self::TIMEZONE);

    if ($office && $date->isSaturday() && !$office->allow_saturday_attendance) {
      return false;
    }

    if ($office && $date->isSunday() && !$office->allow_sunday_attendance) {
      return false;
    }

    $rawDates = Setting::query()
      ->where('setting_key', 'disabled_attendance_dates')
      ->value('setting_value');

    $disabledDates = json_decode((string) $rawDates, true);

    return !is_array($disabledDates) || !in_array($date->toDateString(), $disabledDates, true);
  }

  public function validateMergedAttendance(Attendance $attendance): void {
    $date = Carbon::parse($attendance->date, self::TIMEZONE);

    $office = $attendance->ojt?->office;

    $times = [
      'morning_in' => $attendance->morning_in,
      'morning_out' => $attendance->morning_out,
      'afternoon_in' => $attendance->afternoon_in,
      'afternoon_out' => $attendance->afternoon_out,
    ];

    $errors = [];

    $parsed = [];

    foreach ($times as $slot => $time) {
      $parsed[$slot] = $time
        ? Carbon::parse(
          $date->toDateString() . ' ' . Carbon::parse($time)->format('H:i:s'),
          self::TIMEZONE
        )
        : null;
    }

    $earliestMorningIn = $office?->morning_in
      ? Carbon::parse($date->toDateString() . ' ' . Carbon::parse($office->morning_in)->format('H:i:s'), self::TIMEZONE)
      : $date->copy()->setTime(7, 30);

    $overtimeCutoff = $office?->overtime_cutoff
      ? Carbon::parse($date->toDateString() . ' ' . Carbon::parse($office->overtime_cutoff)->format('H:i:s'), self::TIMEZONE)
      : $date->copy()->setTime(17, 30);

    $afternoonStart = $office?->afternoon_in
      ? Carbon::parse($date->toDateString() . ' ' . Carbon::parse($office->afternoon_in)->format('H:i:s'), self::TIMEZONE)
      : $date->copy()->setTime(12, 0);

    $morningIn = $parsed['morning_in'];
    $morningOut = $parsed['morning_out'];
    $afternoonIn = $parsed['afternoon_in'];
    $afternoonOut = $parsed['afternoon_out'];

    if ($morningIn && $morningIn->lt($earliestMorningIn)) {
      $errors['morningIn'] = ['Morning check-in is earlier than the office schedule.'];
    }

    if ($morningOut) {
      if (!$morningIn) {
        $errors['morningOut'] = ['Morning check-in is required before morning check-out.'];
      } elseif ($morningOut->lt($morningIn->copy()->addMinute())) {
        $errors['morningOut'] = ['Morning check-out must be at least 1 minute after check-in.'];
      }

      if ($morningOut->gte($afternoonStart)) {
        $errors['morningOut'] = ['Morning check-out must be before the afternoon start time.'];
      }
    }

    if ($afternoonIn && $afternoonIn->lt($afternoonStart)) {
      $errors['afternoonIn'] = ['Afternoon check-in is earlier than the office schedule.'];
    }

    if ($afternoonOut) {
      if (!$afternoonIn) {
        $errors['afternoonOut'] = ['Afternoon check-in is required before afternoon check-out.'];
      } elseif ($afternoonOut->lt($afternoonIn->copy()->addMinute())) {
        $errors['afternoonOut'] = ['Afternoon check-out must be at least 1 minute after check-in.'];
      }
    }

    foreach ($parsed as $slot => $time) {
      if ($time && (
        $time->lt($earliestMorningIn) ||
        $time->gt($overtimeCutoff)
      )) {
        $errors[$slot] = ['Attendance time is outside the allowed attendance window.'];
      }
    }

    if ($errors) {
      throw ValidationException::withMessages($errors);
    }
  }

  /**
   * Validate offline attendance times against the office schedule.
   */
  public function validateOfflineSlots(
    array $slots,
    Carbon $date,
    ?Office $office
  ): void {
    $timezone = self::TIMEZONE;

    $times = [
      'morningIn' => $slots['morningIn'] ?? null,
      'morningOut' => $slots['morningOut'] ?? null,
      'afternoonIn' => $slots['afternoonIn'] ?? null,
      'afternoonOut' => $slots['afternoonOut'] ?? null,
    ];

    $parseTime = function (?string $time) use ($date, $timezone) {
      return $time
        ? Carbon::parse($date->toDateString() . ' ' . $time, $timezone)
        : null;
    };

    $morningIn = $parseTime($times['morningIn']);
    $morningOut = $parseTime($times['morningOut']);
    $afternoonIn = $parseTime($times['afternoonIn']);
    $afternoonOut = $parseTime($times['afternoonOut']);

    $earliestMorningIn = $office?->morning_in
      ? Carbon::parse($office->morning_in, $timezone)
      : Carbon::parse(AttendanceConstants::DEFAULT_MORNING_IN_TIME, $timezone);

    $overtimeCutoff = $office?->overtime_cutoff
      ? Carbon::parse($office->overtime_cutoff, $timezone)
      : Carbon::parse(AttendanceConstants::DEFAULT_OVERTIME_CUTOFF_TIME, $timezone);

    $afternoonStart = $office?->afternoon_in
      ? Carbon::parse($office->afternoon_in, $timezone)
      : Carbon::parse(AttendanceConstants::DEFAULT_MORNING_OUT_TIME, $timezone);

    $errors = [];

    if ($morningIn) {
      $earliest = $date->copy()->setTimeFromTimeString(
        $earliestMorningIn->format('H:i:s')
      );

      if ($morningIn->lt($earliest)) {
        $errors['slots.morningIn'] = [
          'Morning check-in is earlier than the office schedule.',
        ];
      }
    }

    if ($morningOut) {
      if (!$morningIn) {
        $errors['slots.morningOut'] = [
          'Morning check-in is required before morning check-out.',
        ];
      } elseif ($morningOut->lt($morningIn->copy()->addMinute())) {
        $errors['slots.morningOut'] = [
          'Morning check-out must be at least 1 minute after check-in.',
        ];
      }

      if ($morningOut->gte($date->copy()->setTimeFromTimeString($afternoonStart->format('H:i:s')))) {
        $errors['slots.morningOut'] = [
          'Morning check-out must be before the afternoon start time.',
        ];
      }
    }

    if ($afternoonIn && $afternoonIn->lt($date->copy()->setTimeFromTimeString($afternoonStart->format('H:i:s')))) {
      $errors['slots.afternoonIn'] = [
        'Afternoon check-in is earlier than the office schedule.',
      ];
    }

    if ($afternoonOut) {
      if (!$afternoonIn) {
        $errors['slots.afternoonOut'] = [
          'Afternoon check-in is required before afternoon check-out.',
        ];
      } elseif ($afternoonOut->lt($afternoonIn->copy()->addMinute())) {
        $errors['slots.afternoonOut'] = [
          'Afternoon check-out must be at least 1 minute after check-in.',
        ];
      }
    }

    foreach ($times as $slot => $time) {
      if (!$time) {
        continue;
      }

      $parsed = $parseTime($time);

      if ($parsed->lt($date->copy()->setTimeFromTimeString($earliestMorningIn->format('H:i:s'))) ||
        $parsed->gt($date->copy()->setTimeFromTimeString($overtimeCutoff->format('H:i:s')))) {

        $errors["slots.$slot"] = [
          'Attendance time is outside the allowed attendance window.',
        ];
      }
    }

    if ($errors) {
      throw ValidationException::withMessages($errors);
    }
  }
}
