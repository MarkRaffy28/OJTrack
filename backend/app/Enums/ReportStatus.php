<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum ReportStatus: string {
  use HasOptions;

  case PENDING = 'pending';
  case APPROVED = 'approved';
  case REJECTED = 'rejected';

  public function label(): string {
    return ucfirst($this->value);
  }
}