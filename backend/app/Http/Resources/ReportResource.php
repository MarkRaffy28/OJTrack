<?php

namespace App\Http\Resources;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;

/**
 * @mixin Report
 */
class ReportResource extends BaseResource {
  protected function default(Request $request): array {
    return [
      'id' => $this->id,
      'role' => 'student',
      'type' => $this->whenLoaded('reportAssignment', fn() => $this->reportAssignment->type),

      'assignment' => $this->whenLoaded('reportAssignment', fn() => [
        'id' => $this->reportAssignment->id,
        'title' => $this->reportAssignment->title,
        'allowLateSubmission' => $this->reportAssignment->allow_late_submission,
      ]),

      'submittedAt' => $this->created_at?->toIso8601String(),

      'deadline' => $this->whenLoaded(
        'reportAssignment',
        fn() => $this->reportAssignment?->due_at?->toIso8601String()
      ),

      'isLate' => $this->is_late,
      'documents' => $this->resolveDocuments(),

      'status' => $this->status,

      'reviewedBy' => $this->whenLoaded(
        'reviewer',
        fn() => $this->reviewer?->full_name
      ),

      'reviewedAt' => $this->reviewed_at?->toIso8601String(),
      'feedback' => $this->feedback ?? null,
    ];
  }

  protected function supervisor(Request $request): array {
    return [
      ...$this->default($request),
      'role' => 'supervisor',
      'studentId' => $this->student_id,
      'ojtId' => $this->ojt_id,

      'student' => $this->whenLoaded('student', fn() => [
        'id' => $this->student->id,
        'fullName' => $this->student->full_name,
        'email' => $this->student->email,
        'user_id' => $this->student->user_id,
        'profilePicture' => $this->student->profile_picture_base64,
      ]),
    ];
  }

  private function resolveDocuments(): ?array {
    if (!$this->document_paths) {
      return null;
    }

    return array_map(function (string $path, int $index) {
      return [
        'name' => basename($path),
        'url' => URL::temporarySignedRoute(
          'api.reports.documents.download',
          now()->addMinutes(30),
          ['report' => $this->id, 'index' => $index],
        ),
      ];
    }, $this->document_paths, array_keys($this->document_paths));
  }
}
