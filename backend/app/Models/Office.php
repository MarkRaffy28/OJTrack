<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string $name
 * @property string|null $address
 * @property string|null $contact_email
 * @property string|null $contact_phone
 * @property \Illuminate\Support\Carbon $morning_in
 * @property \Illuminate\Support\Carbon $morning_out
 * @property \Illuminate\Support\Carbon $afternoon_in
 * @property \Illuminate\Support\Carbon $afternoon_out
 * @property \Illuminate\Support\Carbon $overtime_cutoff
 * @property bool $allow_saturday_attendance
 * @property bool $allow_sunday_attendance
 * @property \Illuminate\Support\Carbon|null $deleted_at
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @property-read string|null $afternoon_shift
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\Attendance> $attendances
 * @property-read int|null $attendances_count
 * @property-read string|null $morning_shift
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\Report> $reports
 * @property-read int|null $reports_count
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\StudentOjt> $studentOjts
 * @property-read int|null $student_ojts_count
 * @property-read \Illuminate\Database\Eloquent\Collection<int, \App\Models\SupervisorDetail> $supervisorDetails
 * @property-read int|null $supervisor_details_count
 * @method static Builder<static>|Office newModelQuery()
 * @method static Builder<static>|Office newQuery()
 * @method static Builder<static>|Office onlyTrashed()
 * @method static Builder<static>|Office query()
 * @method static Builder<static>|Office search(?string $search)
 * @method static Builder<static>|Office sort(?string $sort = 'id', ?string $direction = 'desc')
 * @method static Builder<static>|Office whereAddress($value)
 * @method static Builder<static>|Office whereAfternoonIn($value)
 * @method static Builder<static>|Office whereAfternoonOut($value)
 * @method static Builder<static>|Office whereAllowSaturdayAttendance($value)
 * @method static Builder<static>|Office whereAllowSundayAttendance($value)
 * @method static Builder<static>|Office whereContactEmail($value)
 * @method static Builder<static>|Office whereContactPhone($value)
 * @method static Builder<static>|Office whereCreatedAt($value)
 * @method static Builder<static>|Office whereDeletedAt($value)
 * @method static Builder<static>|Office whereId($value)
 * @method static Builder<static>|Office whereMorningIn($value)
 * @method static Builder<static>|Office whereMorningOut($value)
 * @method static Builder<static>|Office whereName($value)
 * @method static Builder<static>|Office whereOvertimeCutoff($value)
 * @method static Builder<static>|Office whereUpdatedAt($value)
 * @method static Builder<static>|Office withTrashed(bool $withTrashed = true)
 * @method static Builder<static>|Office withoutTrashed()
 * @mixin \Eloquent
 */
class Office extends Model {
  use HasFactory, SoftDeletes;

  /**
   * Get the fillable attributes for the model.
   *
   * @return array<int, string>
   */
  public function getFillable(): array {
    return [
      'name',
      'address',
      'contact_email',
      'contact_phone',
      'morning_in',
      'morning_out',
      'afternoon_in',
      'afternoon_out',
      'overtime_cutoff',
      'allow_saturday_attendance',
      'allow_sunday_attendance',
    ];
  }

  /**
   * Include custom accessors when model is converted to JSON or Array.
   *
   * @return array<int, string>
   */
  public function getAppends(): array {
    return [
      'morning_shift',
      'afternoon_shift',
    ];
  }

  /**
   * Get the attributes that should be cast.
   *
   * @return array<string, string>
   */
  protected function casts(): array {
    return [
      'morning_in' => 'datetime:H:i:s',
      'morning_out' => 'datetime:H:i:s',
      'afternoon_in' => 'datetime:H:i:s',
      'afternoon_out' => 'datetime:H:i:s',
      'overtime_cutoff' => 'datetime:H:i:s',
      'allow_saturday_attendance' => 'boolean',
      'allow_sunday_attendance' => 'boolean',
    ];
  }

  /**
   * Get the formatted morning shift hours (e.g., "08:00 AM - 12:00 PM").
   */
  protected function morningShift(): Attribute {
    return Attribute::make(
      get: fn(): ?string => ($this->morning_in && $this->morning_out)
      ? Carbon::parse($this->morning_in)->format('h:i A') . ' - ' . Carbon::parse($this->morning_out)->format('h:i A')
      : null
    );
  }

  /**
   * Get the formatted afternoon shift hours (e.g., "01:00 PM - 05:00 PM").
   */
  protected function afternoonShift(): Attribute {
    return Attribute::make(
      get: fn(): ?string => ($this->afternoon_in && $this->afternoon_out)
      ? Carbon::parse($this->afternoon_in)->format('h:i A') . ' - ' . Carbon::parse($this->afternoon_out)->format('h:i A')
      : null
    );
  }

  public function supervisorDetails(): HasMany {
    return $this->hasMany(SupervisorDetail::class, 'office_id');
  }

  public function studentOjts(): HasMany {
    return $this->hasMany(StudentOjt::class, 'office_id');
  }

  public function attendances(): HasManyThrough {
    return $this->hasManyThrough(Attendance::class, StudentOjt::class, 'office_id', 'ojt_id');
  }

  public function reports(): HasManyThrough {
    return $this->hasManyThrough(Report::class, StudentOjt::class, 'office_id', 'ojt_id');
  }

  public function scopeSearch(Builder $query, ?string $search): void {
    $query->when($search, function (Builder $query, string $search) {
      $query->where(function (Builder $query) use ($search) {
        $query
          ->where('name', 'like', "%{$search}%")
          ->orWhere('contact_email', 'like', "%{$search}%")
          ->orWhere('contact_phone', 'like', "%{$search}%")
          ->orWhere('address', 'like', "%{$search}%")
          ->orWhere('morning_in', 'like', "%{$search}%")
          ->orWhere('morning_out', 'like', "%{$search}%")
          ->orWhere('afternoon_in', 'like', "%{$search}%")
          ->orWhere('afternoon_out', 'like', "%{$search}%");
      });
    });
  }

  public function scopeSort(Builder $query, ?string $sort = 'id', ?string $direction = 'desc'): void {
    $sortableColumns = ['id', 'name', 'contact_email', 'created_at', 'updated_at'];
    $direction = in_array(strtolower($direction ?? 'desc'), ['asc', 'desc']) ? $direction : 'desc';
    $sort = in_array($sort, $sortableColumns) ? $sort : 'id';

    $query->orderBy($sort, $direction);
  }
}
