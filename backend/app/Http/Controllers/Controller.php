<?php

namespace App\Http\Controllers;

use App\Enums\ActivityAction;
use App\Models\User;
use App\Services\ActivityService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

abstract class Controller {
  protected function actor(): ?User {
    /** @var User|null $user */
    $user = Auth::user();

    return $user;
  }

  protected function logActivity(
    ActivityAction $action,
    ?Model $subject = null,
    array $properties = [],
  ): void {
    $actor = $this->actor();

    if (!$actor)
      return;

    app(ActivityService::class)->log($actor, $action, $subject, $properties);
  }

  /**
   * Restrict a query to the cohort selected in the web session.
   *
   * The relation is configurable because index queries use different models:
   * most point directly to Ojt, while evaluations point through StudentOjt.
   */
  protected function selectedCohortQuery(Builder $query, string $relation = 'ojt'): Builder {
    $cohort = session('selected_cohort');

    return $query->when(
      is_array($cohort) && isset($cohort['academic_year'], $cohort['term']),

      fn(Builder $query) => $query->whereHas($relation, fn(Builder $ojt) => $ojt
        ->where('academic_year', $cohort['academic_year'])
        ->where('term', $cohort['term']))
    );
  }
}
