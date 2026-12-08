<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum OjtStatus: string {
  use HasOptions;

  case PENDING = 'pending';
  case ONGOING = 'ongoing';
  case COMPLETED = 'completed';
  case DROPPED = 'dropped';

  public function label(): string {
    return ucfirst($this->value);
  }
}