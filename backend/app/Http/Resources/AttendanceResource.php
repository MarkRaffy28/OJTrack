<?php

namespace App\Http\Resources;

use App\Constants\AttendanceConstants;
use App\Models\Attendance;
use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * @mixin Attendance
 */
class AttendanceResource extends BaseResource {
  protected function default(Request $request): array {
    return [
      'id' => $this->id,
      'date' => $this->date?->format('Y-m-d'),

      'flags' => $this->getFlags(),

      'logs' => [
        $this->formatTime($this->morning_in),
        $this->formatTime($this->morning_out),
        $this->formatTime($this->afternoon_in),
        $this->formatTime($this->afternoon_out),
      ],

      'totalHours' => $this->total_hours,
      'overtimeHours' => $this->overtime_hours,
      'overtimeApproved' => (bool) $this->is_overtime_approved,
    ];
  }

  protected function monthly(Request $request): array {
    return collect($this->resource)->map(fn(object $group) => [
      'month' => $group->month,
      'days' => collect($group->days)->map(
        fn($day) => (new static($day))->default($request)
      )->values()->all(),
    ])->values()->all();
  }

  private function getFlags(): int {
    $flags = 0;

    $values = [
      'morning_in' => $this->morning_in,
      'morning_out' => $this->morning_out,
      'afternoon_in' => $this->afternoon_in,
      'afternoon_out' => $this->afternoon_out,
    ];

    foreach ($values as $slot => $value) {
      if ($value !== null) {
        $flags |= AttendanceConstants::FLAGS[$slot];
      }

      if ($value !== null && $this->{"{$slot}_verified"}) {
        $flags |= AttendanceConstants::FLAGS["{$slot}_verified"];
      }
    }

    return $flags;
  }

  private function formatTime(?Carbon $time): ?string {
    return $time?->format('H:i');
  }
}