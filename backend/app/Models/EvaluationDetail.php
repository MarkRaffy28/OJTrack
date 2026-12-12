<?php

namespace App\Models;

use App\Enums\EvaluationStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $evaluation_id
 * @property int $evaluator_id
 * @property string $evaluation_type
 * @property string|null $period
 * @property string|null $period_key
 * @property array<array-key, mixed>|null $criteria_scores
 * @property string|null $remarks
 * @property int $total_points
 * @property EvaluationStatus $status
 * @property \Illuminate\Support\Carbon|null $submitted_at
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @property-read \App\Models\Evaluation $evaluation
 * @property-read \App\Models\User|null $evaluator
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereCriteriaScores($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereEvaluationId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereEvaluationType($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereEvaluatorId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail wherePeriod($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail wherePeriodKey($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereRemarks($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereStatus($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereSubmittedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereTotalPoints($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EvaluationDetail whereUpdatedAt($value)
 * @mixin \Eloquent
 */
class EvaluationDetail extends Model {
  public function getFillable(): array {
    return [
      'evaluation_id', 'evaluator_id', 'evaluation_type', 'period',
      'criteria_scores', 'remarks', 'total_points', 'status', 'submitted_at',
    ];
  }

  protected function casts(): array {
    return [
      'criteria_scores' => 'array',
      'status' => EvaluationStatus::class,
      'submitted_at' => 'datetime',
    ];
  }

  public function evaluation(): BelongsTo { return $this->belongsTo(Evaluation::class); }
  public function evaluator(): BelongsTo { return $this->belongsTo(User::class, 'evaluator_id'); }
}
