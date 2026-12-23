<?php

namespace App\Models;

use App\Constants\AttendanceConstants;
use App\Http\Resources\AttendanceResource;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

/**
 * @mixin IdeHelperAttendance
 */
class Attendance extends Model {
  use HasFactory;

  /**
   * The table associated with the model.
   *
   * @var string
   */
  protected $table = 'attendance';

  /**
   * Get the relationships that should always be eager loaded.
   *
   * @return array<int, string>
   */
  public function getWith(): array {
    return [
      'student',
      'ojt.office',
    ];
  }

  /**
   * Get the fillable attributes for the model.
   *
   * @return array<int, string>
   */
  public function getFillable(): array {
    return [
      'student_id',
      'ojt_id',
      'date',
      'morning_in',
      'morning_in_verified',
      'morning_out',
      'morning_out_verified',
      'afternoon_in',
      'afternoon_in_verified',
      'afternoon_out',
      'afternoon_out_verified',
    ];
  }

  /**
   * Get the accessors to append to the model's array form.
   *
   * @return array<int, string>
   */
  public function getAppends(): array {
    return [
      'day',
      'month',
      'approved_hours',
      'total_hours',
      'overtime_hours',
      'is_overtime_approved',
      'is_fully_approved',
      'attendance_statuses',
    ];
  }

  /**
   * Get the attributes that should be cast.
   *
   * @return array<string, string>
   */
  protected function casts(): array {
    return [
      'date' => 'date:Y-m-d',
      'morning_in' => 'datetime:H:i',
      'morning_out' => 'datetime:H:i',
      'afternoon_in' => 'datetime:H:i',
      'afternoon_out' => 'datetime:H:i',
      'morning_in_verified' => 'boolean',
      'morning_out_verified' => 'boolean',
      'afternoon_in_verified' => 'boolean',
      'afternoon_out_verified' => 'boolean',
    ];
  }

  protected function day(): Attribute {
    return Attribute::make(
      get: fn(): ?string => $this->date?->format('Y-m-d'),
    );
  }

  protected function month(): Attribute {
    return Attribute::make(
      get: fn(): ?string => $this->date?->format('Y-m'),
    );
  }

  protected function approvedHours(): Attribute {
    return Attribute::make(
      get: function (): float {
        $total = 0.0;

        if ($this->morning_in && $this->morning_out && $this->morning_in_verified && $this->morning_out_verified) {
          $total += $this->sessionHours($this->morning_in, $this->morning_out);
        }

        if ($this->afternoon_in && $this->afternoon_out && $this->afternoon_in_verified && $this->afternoon_out_verified) {
          $total += $this->sessionHours($this->afternoon_in, $this->afternoon_out);
        }

        return round($total, AttendanceConstants::HOURS_PRECISION);
      }
    );
  }

  protected function totalHours(): Attribute {
    return Attribute::make(
      get: function (): float {
        $total = 0.0;

        if ($this->morning_in && $this->morning_out) {
          $total += $this->sessionHours($this->morning_in, $this->morning_out);
        }

        if ($this->afternoon_in && $this->afternoon_out) {
          $total += $this->sessionHours($this->afternoon_in, $this->afternoon_out);
        }

        return round($total, AttendanceConstants::HOURS_PRECISION);
      }
    );
  }

  protected function overtimeHours(): Attribute {
    return Attribute::make(
      get: function (): float {
        $office = $this->ojt?->office;

        if (!$office || !$this->afternoon_out || !$office->afternoon_out) {
          return 0.0;
        }

        $start = Carbon::parse($office->afternoon_out);
        $cutoff = Carbon::parse($office->overtime_cutoff ?? AttendanceConstants::DEFAULT_OVERTIME_CUTOFF_TIME);
        $out = Carbon::parse($this->afternoon_out);

        if ($out->lessThanOrEqualTo($start)) {
          return 0.0;
        }

        $effectiveOut = $out->greaterThan($cutoff) ? $cutoff : $out;

        return round(max(0, $start->diffInMinutes($effectiveOut, false)) /
          AttendanceConstants::MINUTES_PER_HOUR, AttendanceConstants::HOURS_PRECISION);
      }
    );
  }

  protected function isOvertimeApproved(): Attribute {
    return Attribute::make(
      get: fn(): bool => (bool) $this->afternoon_out_verified && $this->overtime_hours > 0
    );
  }

  protected function isFullyApproved(): Attribute {
    return Attribute::make(
      get: fn(): bool => (bool) (
        $this->morning_in_verified &&
        $this->morning_out_verified &&
        $this->afternoon_in_verified &&
        $this->afternoon_out_verified
      )
    );
  }

  protected function attendanceStatuses(): Attribute {
    return Attribute::make(
      get: function (): array {
        // Safely evaluate office schedule without triggering LazyLoadingViolationException
        $office = $this->relationLoaded('ojt') && $this->ojt?->relationLoaded('office')
          ? $this->ojt?->office
          : null;

        $statuses = [];

        if (!$this->morning_in) {
          return ['absent'];
        }

        if ($office?->morning_in && $this->isAfterSchedule($this->morning_in, $office->morning_in)) {
          $statuses[] = 'late';
        }

        if ($office?->morning_out && $this->morning_out && $this->isBeforeSchedule($this->morning_out, $office->morning_out)) {
          $statuses[] = 'early out';
        }

        if ($office?->afternoon_out && $this->afternoon_out && $this->isBeforeSchedule($this->afternoon_out, $office->afternoon_out)) {
          $statuses[] = 'early out';
        }

        if (($this->morning_in && !$this->morning_out) || ($this->afternoon_in && !$this->afternoon_out)) {
          $statuses[] = 'incomplete';
        }

        return array_values(array_unique($statuses ?: ['present']));
      }
    );
  }

  public function scopeFilter(Builder $query, array $filters): void {
    $query
      ->when($filters['office_id'] ?? null, function (Builder $query, $officeId) {
        $query->whereHas('ojt', fn(Builder $q) => $q->where('office_id', $officeId));
      })
      ->when($filters['student_id'] ?? null, function ($query, $studentId) {
        $query->where('student_id', $studentId);
      })
      ->when($filters['date_range'] ?? null, function (Builder $query, string $dateRange) {
        if (str_contains($dateRange, ' to ')) {
          [$startDate, $endDate] = explode(' to ', $dateRange);
          $query->whereBetween('date', [trim($startDate), trim($endDate)]);
        } else {
          $query->whereDate('date', trim($dateRange));
        }
      });
  }

  public function scopeSort(Builder $query, ?string $sort = 'date', ?string $direction = 'desc'): void {
    $direction = in_array(strtolower($direction ?? 'desc'), ['asc', 'desc']) ? $direction : 'desc';

    match ($sort) {
      'student' => $query->whereHas('student', fn(Builder $q) =>
        $q->orderBy('first_name', $direction)->orderBy('last_name', $direction)
      ),
      'office' => $query->whereHas('ojt', fn(Builder $q) =>
        $q->whereHas('office', fn(Builder $q2) => $q2->orderBy('name', $direction))
      ),
      'supervisor' => $query->whereHas('ojt', fn(Builder $q) =>
        $q->whereHas('supervisor', fn(Builder $q2) => $q2->orderBy('first_name', $direction)->orderBy('last_name', $direction))
      ),
      'date' => $query->orderBy($sort, $direction),
      default => $query->orderBy('date', $direction),
    };
  }

  public static function groupByMonth(Collection $attendances): Collection {
    return $attendances
      ->groupBy(fn(self $attendance) => $attendance->date?->format('Y-m'))
      ->map(fn(Collection $days, string $month) => (object) [
        'month' => $month,
        'days' => AttendanceResource::collection($days->values()),
      ])
      ->values();
  }

  public function student(): BelongsTo {
    return $this->belongsTo(User::class, 'student_id');
  }

  public function ojt(): BelongsTo {
    return $this->belongsTo(StudentOjt::class, 'ojt_id');
  }

  private function sessionHours(mixed $timeIn, mixed $timeOut): float {
    $start = Carbon::parse((string) $timeIn);
    $end = Carbon::parse((string) $timeOut);

    return max(0, round($start->diffInMinutes($end, false) / AttendanceConstants::MINUTES_PER_HOUR, AttendanceConstants::HOURS_PRECISION));
  }

  private function isAfterSchedule(mixed $actual, mixed $scheduled): bool {
    return Carbon::parse((string) $actual)->format('H:i') > Carbon::parse((string) $scheduled)->format('H:i');
  }

  private function isBeforeSchedule(mixed $actual, mixed $scheduled): bool {
    return Carbon::parse((string) $actual)->format('H:i') < Carbon::parse((string) $scheduled)->format('H:i');
  }
}
