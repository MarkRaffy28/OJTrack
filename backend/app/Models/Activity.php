<?php

namespace App\Models;

use App\Enums\ActivityAction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * @mixin IdeHelperActivity
 */
class Activity extends Model {
  public function getFillable(): array {
    return [
      'user_id',
      'action',
      'subject_id',
      'subject_type',
      'description',
      'properties',
      'ip_address',
      'user_agent',
    ];
  }

  protected function casts(): array {
    return [
      'action' => ActivityAction::class,
      'properties' => 'array',
    ];
  }

  public function scopeFilter(Builder $query, array $filters): void {
    $query
      ->when($filters['user_id'] ?? null, function (Builder $query, $userId) {
        $query->where('user_id', $userId);
      })
      ->when($filters['action'] ?? null, function (Builder $query, $action) {
        $query->where('action', $action);
      })
      ->when($filters['date_range'] ?? null, function (Builder $query, string $dateRange) {
        if (str_contains($dateRange, ' to ')) {
          [$startDate, $endDate] = explode(' to ', $dateRange);
          $query->whereBetween('created_at', [trim($startDate) . ' 00:00:00', trim($endDate) . ' 23:59:59']);
        } else {
          $query->whereDate('created_at', trim($dateRange));
        }
      });
  }

  public function scopeSort(Builder $query, ?string $sort = 'created_at', ?string $direction = 'desc'): void {
    $direction = in_array(strtolower($direction ?? 'desc'), ['asc', 'desc']) ? $direction : 'desc';

    match ($sort) {
      'action' => $query->orderBy('action', $direction),
      'user' => $query->whereHas('actor', fn(Builder $q) =>
        $q->orderBy('first_name', $direction)->orderBy('last_name', $direction)
      ),
      'created_at' => $query->orderBy('created_at', $direction),
      default => $query->orderBy('created_at', $direction),
    };
  }

  public function actor(): BelongsTo {
    return $this->belongsTo(User::class, 'user_id');
  }

  public function subject(): MorphTo {
    return $this->morphTo();
  }
}