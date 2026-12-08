<?php

namespace App\Enums;

use App\Traits\HasOptions;
use Illuminate\Support\Number;

enum AcademicYear: int {
  use HasOptions;

  case FOUR = 4;

  public function label(): string {
    return Number::ordinal($this->value);
  }
}