<?php

namespace App\Models;

use App\Enums\AcademicYear;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @mixin IdeHelperStudentDetail
 */
class StudentDetail extends Model {
  public function getFillable(): array {
    return [
      'user_id',
      'year',
      'program',
      'major',
      'section',
    ];
  }

  protected function casts(): array {
    return [
      'year' => AcademicYear::class,
    ];
  }

  public function user(): BelongsTo {
    return $this->belongsTo(User::class);
  }

}
