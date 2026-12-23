<?php

namespace App\Models;

use App\Enums\OjtTerm;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @mixin IdeHelperOjt
 */
class Ojt extends Model {
  use HasFactory;

  /**
   * Get the fillable attributes for the model.
   *
   * @return array<int, string>
   */
  public function getFillable(): array {
    return [
      'academic_year',
      'term',
      'start_date',
      'end_date',
    ];
  }

  /**
   * Get the attributes that should be cast.
   *
   * @return array<string, string>
   */
  protected function casts(): array {
    return [
      'term' => OjtTerm::class,
      'start_date' => 'date',
      'end_date' => 'date',
    ];
  }

  public function studentOjts(): HasMany {
    return $this->hasMany(StudentOjt::class);
  }
}
