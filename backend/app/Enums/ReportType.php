<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum ReportType: string {
  use HasOptions;

  case DAILY = 'daily';
  case WEEKLY = 'weekly';
  case MONTHLY = 'monthly';
  case TERMINAL = 'terminal';

  public function label(): string {
    return ucfirst($this->value);
  }
}