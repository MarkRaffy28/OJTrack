<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum EvaluationStatus: string {
  use HasOptions;

  case DRAFT = 'draft';
  case SUBMITTED = 'submitted';
  case FINALIZED = 'finalized';

  public function label(): string {
    return ucwords($this->value);
  }
}