<?php

namespace App\Models;

use App\Enums\AcademicProgram;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @mixin IdeHelperInstructorDetail
 */
class InstructorDetail extends Model {
  public function getFillable(): array {
    return [
      'user_id',
      'program',
      'department',
      'section',
    ];
  }

  protected function casts(): array {
    return [
      'program' => AcademicProgram::class,
    ];
  }

  public function user(): BelongsTo {
    return $this->belongsTo(User::class);
  }
}
