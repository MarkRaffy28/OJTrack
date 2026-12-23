<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @mixin IdeHelperEvaluationCriteriaConfig
 */
class EvaluationCriteriaConfig extends Model {
  protected $table = 'evaluation_criteria';

  public function getFillable(): array {
    return ['criteria'];
  }

  protected function casts(): array {
    return ['criteria' => 'array'];
  }
}
