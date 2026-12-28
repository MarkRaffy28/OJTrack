<?php

namespace App\Http\Controllers\Api;

use App\Enums\OjtStatus;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Report\CreateReportRequest;
use App\Http\Requests\Report\UpdateReportRequest;
use App\Http\Resources\ReportResource;
use App\Models\Report;
use App\Models\ReportAssignment;
use App\Models\StudentOjt;
use App\Models\User;
use App\Models\Setting;
use App\Enums\SettingKey;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ReportController extends Controller {

  public function templates(): JsonResponse {
    $keys = [
      'daily' => SettingKey::REPORT_TEMPLATE_DAILY->value,
      'weekly' => SettingKey::REPORT_TEMPLATE_WEEKLY->value,
      'monthly' => SettingKey::REPORT_TEMPLATE_MONTHLY->value,
      'terminal' => SettingKey::REPORT_TEMPLATE_TERMINAL->value,
    ];
    $settings = Setting::whereIn('setting_key', array_values($keys))->get()->keyBy('setting_key');

    return response()->json(collect($keys)->mapWithKeys(fn ($key, $type) => [
      $type => ($path = $settings->get($key)?->setting_value)
        ? ['path' => $path, 'url' => asset('storage/' . $path)]
        : null,
    ]));
  }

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

  protected function storeDocuments(array $files): array {
    return array_map(fn($file) => $file->store('reports', 'public'), $files);
  }

  public function index(Request $request): JsonResource {
    $user = $request->user();

    if ($user->role === UserRole::SUPERVISOR) {
      $reports = Report::with(['student', 'reviewer', 'reportAssignment'])
        ->whereHas('ojt', function ($q) use ($user) {
          $q->whereHas('supervisor', fn ($supervisor) => $supervisor->whereKey($user->id));
        })
        ->orderBy('created_at', 'desc')
        ->get();

      return ReportResource::collection(
        $reports->map(fn($report) => ReportResource::withVariant($report, 'supervisor'))
      );
    }

    $reports = Report::with(['reviewer', 'reportAssignment'])
      ->where('student_id', $user->id)
      ->orderBy('created_at', 'desc')
      ->get();

    return ReportResource::collection($reports);
  }

  public function downloadDocument(Report $report, int $index) {
    $paths = $report->document_paths ?? [];

    if (!isset($paths[$index]) || !Storage::disk('public')->exists($paths[$index])) {
      abort(404);
    }

    return Storage::disk('public')->response($paths[$index], basename($paths[$index]));
  }

  public function summary(Request $request): JsonResponse {
    $user = $request->user();

    $query = Report::query();

    if ($user->role === UserRole::SUPERVISOR) {
      $query->whereHas('ojt', function ($q) use ($user) {
        $q->whereHas('supervisor', fn ($supervisor) => $supervisor->whereKey($user->id));
      });
    } else {
      $query->where('student_id', $user->id);
    }

    return response()->json([
      'total' => (clone $query)->count(),
      'pending' => (clone $query)->where('status', 'pending')->count(),
      'approved' => (clone $query)->where('status', 'approved')->count(),
      'rejected' => (clone $query)->where('status', 'rejected')->count(),
    ]);
  }

  public function assignments(Request $request): JsonResponse {
    $ojt = $this->getOngoingOjt($request->user());
    $assignments = ReportAssignment::query()
      ->with(['reports' => fn($q) => $q->where('student_id', $request->user()->id)])
      ->where('ojt_id', $ojt->ojt_id)
      ->whereNotNull('published_at')
      ->latest('due_at')
      ->get()
      ->map(fn($assignment) => [
        'id' => $assignment->id,
        'title' => $assignment->title,
        'type' => $assignment->type->value,
        'dueAt' => $assignment->due_at?->toIso8601String(),
        'allowLateSubmission' => $assignment->allow_late_submission,
        'submitted' => $assignment->reports->isNotEmpty(),
        'report' => $assignment->reports->first() ? ReportResource::make($assignment->reports->first())->resolve() : null,
      ]);

    return response()->json($assignments);
  }

  public function show(Request $request, int $id): JsonResource|JsonResponse {
    $user = $request->user();

    $query = Report::with(['student', 'reviewer', 'reportAssignment'])->where('id', $id);

    if ($user->role === UserRole::SUPERVISOR) {
      $query->whereHas('ojt', function ($q) use ($user) {
        $q->whereHas('supervisor', fn ($supervisor) => $supervisor->whereKey($user->id));
      });
    } else {
      $query->where('student_id', $user->id);
    }

    $report = $query->first();

    if (!$report) {
      return response()->json(['message' => 'Report not found.'], 404);
    }

    return ReportResource::make($report);
  }

  public function store(CreateReportRequest $request): JsonResource|JsonResponse {
    $user = $request->user();
    $ojt  = $this->getOngoingOjt($user);
    $data = $request->validated();

    $assignment = ReportAssignment::whereKey($data['reportAssignmentId'])
      ->where('ojt_id', $ojt->ojt_id)
      ->whereNotNull('published_at')
      ->first();

    if (!$assignment) {
      return response()->json(['message' => 'Report assignment not found for your current OJT cohort.'], 404);
    }

    if (Report::where('report_assignment_id', $assignment->id)->where('student_id', $user->id)->exists()) {
      return response()->json(['message' => 'You have already submitted this assignment.'], 422);
    }

    $late = $assignment->due_at && now()->greaterThan($assignment->due_at);

    if ($late && !$assignment->allow_late_submission) {
      return response()->json(['message' => 'This assignment is past due and no longer accepts submissions.'], 422);
    }

    $documentPaths = [];

    if ($request->hasFile('documents')) {
      $documentPaths = $this->storeDocuments($request->file('documents'));
    }

    $report = Report::create([
      'student_id'     => $user->id,
      'report_assignment_id' => $assignment->id,
      'ojt_id'         => $ojt->id,
      'document_paths' => $documentPaths ?: null,
      'is_late'        => $late,
      'status'         => ReportStatus::PENDING,
    ]);

    $report->load(['student', 'reviewer', 'reportAssignment']);

    return ReportResource::make($report);
  }

  public function update(UpdateReportRequest $request, int $id): JsonResource|JsonResponse {
    $user = $request->user();

    $report = Report::where('id', $id)
      ->when(!$user->isAdmin() && !$user->isSuperAdmin(), fn($q) => $q->where('student_id', $user->id))
      ->first();

    if (!$report) {
      return response()->json(['message' => 'Report not found.'], 404);
    }

    if (!$user->isAdmin() && !$user->isSuperAdmin() && $report->status !== ReportStatus::PENDING) {
      return response()->json(['message' => 'Only pending reports can be updated.'], 422);
    }

    $data = $request->validated();

    if ($request->hasFile('documents')) {
      $report->document_paths = $this->storeDocuments($request->file('documents'));
    }

    $report->save();
    $report->load(['student', 'reviewer', 'reportAssignment']);

    return ReportResource::make($report);
  }

  public function destroy(Request $request, int $id): JsonResponse {
    $user = $request->user();

    $report = Report::where('id', $id)
      ->when(!$user->isAdmin() && !$user->isSuperAdmin(), fn($q) => $q->where('student_id', $user->id))
      ->first();

    if (!$report) {
      return response()->json(['message' => 'Report not found.'], 404);
    }

    if (!$user->isAdmin() && !$user->isSuperAdmin() && $report->status !== ReportStatus::PENDING) {
      return response()->json(['message' => 'Only pending reports can be deleted.'], 422);
    }

    $report->delete();

    return response()->json(['message' => 'Report deleted successfully.']);
  }

  public function review(Request $request, int $id): JsonResource|JsonResponse {
    $user = $request->user();

    if (!$user->isSupervisor() && !$user->isAdmin() && !$user->isSuperAdmin()) {
      return response()->json(['message' => 'Unauthorized.'], 403);
    }

    $validated = $request->validate([
      'status'   => ['nullable', 'string', 'in:approved,rejected'],
      'feedback' => ['nullable', 'string'],
    ]);

    $report = Report::where('id', $id)
      ->when($user->isSupervisor(), function ($q) use ($user) {
        $q->whereHas('ojt', function ($q) use ($user) {
          $q->whereHas('supervisor', fn ($supervisor) => $supervisor->whereKey($user->id));
        });
      })
      ->first();

    if (!$report) {
      return response()->json(['message' => 'Report not found.'], 404);
    }

    if (!empty($validated['status'])) {
      $report->status = $validated['status'];
    }

    $report->reviewed_by = $user->id;
    $report->reviewed_at = now();
    $report->feedback = $validated['feedback'] ?? null;
    $report->save();

    $report->load(['student', 'reviewer', 'reportAssignment']);

    return ReportResource::make($report);
  }

}
