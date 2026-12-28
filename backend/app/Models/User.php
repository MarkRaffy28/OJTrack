<?php

namespace App\Models;

use App\Enums\AccountStatus;
use App\Enums\UserGender;
use App\Enums\UserRole;
use App\Models\EmergencyContact;
use App\Models\InstructorDetail;
use App\Models\StudentDetail;
use App\Models\StudentOjt;
use App\Models\SupervisorDetail;
use App\Utils\ProfilePictureUtil;
use Illuminate\Auth\MustVerifyEmail as MustVerifyEmailTrait;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @mixin IdeHelperUser
 */
class User extends Authenticatable implements MustVerifyEmail {
  use HasApiTokens, HasFactory, MustVerifyEmailTrait, Notifiable, SoftDeletes;

  /**
   * Get the fillable attributes for the model.
   *
   * @return array<int, string>
   */
  public function getFillable(): array {
    return [
      'username',
      'password',
      'profile_picture',
      'first_name',
      'middle_name',
      'last_name',
      'extension_name',
      'user_id',
      'birth_date',
      'gender',
      'home_address',
      'present_address',
      'contact_number',
      'email',
      'email_verified_at',
      'role',
      'status',
      'activated_at',
    ];
  }

  /**
   * Get the hidden attributes for the model.
   *
   * @return array<int, string>
   */
  public function getHidden(): array {
    return [
      'password',
      'remember_token',
    ];
  }

  /**
   * Get the accessors to append to the model's array form.
   *
   * @return array<int, string>
   */
  public function getAppends(): array {
    return [
      'full_name',
    ];
  }

  /**
   * Get the attributes that should be cast.
   *
   * @return array<string, string>
   */
  protected function casts(): array {
    return [
      'birth_date' => 'date:Y-m-d',
      'gender' => UserGender::class,
      'email_verified_at' => 'datetime',
      'password' => 'hashed',
      'role' => UserRole::class,
      'status' => AccountStatus::class,
      'activated_at' => 'datetime',
    ];
  }

  protected function profilePictureBase64(): Attribute {
    return Attribute::make(
      get: fn() => ProfilePictureUtil::toBase64($this->profile_picture),
    );
  }

  /**
   * Get the user's full name.
   */
  protected function fullName(): Attribute {
    return Attribute::make(
      get: fn(): string => trim(implode(' ', array_filter([
        $this->first_name,
        $this->middle_name,
        $this->last_name,
        $this->extension_name,
      ])))
    );
  }

  /**
   * Get the user's display name.
   */
  protected function displayName(): Attribute {
    return Attribute::make(
      get: fn(): string => trim(implode(' ', array_filter([
        $this->first_name,
        $this->middle_name ? $this->middle_name[0] . '.' : null,
        $this->last_name,
        $this->extension_name,
      ])))
    );
  }

  public function studentDetail(): HasOne {
    return $this->hasOne(StudentDetail::class);
  }

  public function instructorDetail(): HasOne {
    return $this->hasOne(InstructorDetail::class);
  }
  public function supervisorDetail(): HasOne {
    return $this->hasOne(SupervisorDetail::class);
  }

  public function emergencyContacts(): HasMany {
    return $this->hasMany(EmergencyContact::class);
  }

  public function scopeSearch(Builder $query, ?string $search): void {
    $query->when($search, function (Builder $query, string $search) {
      $query->where(function (Builder $query) use ($search) {
        $query
          ->where('user_id', 'like', "%{$search}%")
          ->orWhere('username', 'like', "%{$search}%")
          ->orWhere('first_name', 'like', "%{$search}%")
          ->orWhere('middle_name', 'like', "%{$search}%")
          ->orWhere('last_name', 'like', "%{$search}%")
          ->orWhere('email', 'like', "%{$search}%")
          ->orWhere('contact_number', 'like', "%{$search}%");
      });
    });
  }

  public function scopeFilter(Builder $query, array $filters): void {
    $query
      ->when($filters['role'] ?? null, fn(Builder $query, $role) =>
        $query->where('role', $role)
      )
      ->when($filters['status'] ?? null, fn(Builder $query, $status) =>
        $query->where('status', $status)
      );
  }

  public function scopeSort(Builder $query, ?string $sort = 'id', ?string $direction = 'desc'): void {
    $sortableColumns = ['id', 'user_id', 'username', 'email', 'role', 'status', 'created_at'];
    $direction = in_array($direction, ['asc', 'desc']) ? $direction : 'desc';

    if ($sort === 'full_name') {
      $query
        ->orderBy('first_name', $direction)
        ->orderBy('middle_name', $direction)
        ->orderBy('last_name', $direction);

      return;
    }

    $sort = in_array($sort, $sortableColumns) ? $sort : 'id';

    $query->orderBy($sort, $direction);
  }

  public function scopeVisibleTo(Builder $query, User $viewer): Builder {
    if (!$viewer->isAdmin() && !$viewer->isSuperAdmin()) {
      $query->where('role', '!=', UserRole::SUPER_ADMIN);
    }

    if ($viewer->isSuperAdmin()) {
      return $query;
    }

    if ($viewer->isInstructor()) {
      return $query
        ->where('role', UserRole::STUDENT->value)
        ->whereHas('studentOjts', fn($q) => $q->where('instructor_id', $viewer->id));
    }

    if ($viewer->isSupervisor()) {
      return $query
        ->where('role', UserRole::STUDENT->value)
        ->whereHas(
          'studentOjts.office.supervisorDetails',
          fn($q) => $q->where('user_id', $viewer->id)
        );
    }

    if ($viewer->isAdmin()) {
      return $query;
    }

    return $query->whereKey($viewer->id);
  }

  public function hasRole(UserRole $role): bool {
    return $this->role === $role;
  }

  public function isAdmin(): bool {
    return $this->hasRole(UserRole::ADMIN);
  }

  public function isSuperAdmin(): bool {
    return $this->hasRole(UserRole::SUPER_ADMIN);
  }

  public function isInstructor(): bool {
    return $this->hasRole(UserRole::INSTRUCTOR);
  }

  public function isStudent(): bool {
    return $this->hasRole(UserRole::STUDENT);
  }

  public function isSupervisor(): bool {
    return $this->hasRole(UserRole::SUPERVISOR);
  }

  public function currentOjt(): HasOne {
    return $this->hasOne(StudentOjt::class, 'student_id')->latestOfMany();
  }

  public function studentOjts(): HasMany {
    return $this->hasMany(StudentOjt::class, 'student_id');
  }

  public function supervisedOjts(): HasManyThrough {
    return $this->hasManyThrough(StudentOjt::class, SupervisorDetail::class, 'user_id', 'office_id', 'id', 'office_id');
  }

  public function createdReportAssignments(): HasMany {
    return $this->hasMany(ReportAssignment::class, 'created_by');
  }
}
