<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum AccountStatus: string {
  use HasOptions;

  case PRE_ACTIVATED = 'pre_activated';
  case ACTIVE = 'active';
  case SUSPENDED = 'suspended';

  public function label(): string {
    return str($this->name)
      ->lower()
      ->replace('_', ' ')
      ->ucwords()
      ->toString();
  }

  public function class(): string {
    return match ($this) {
      self::ACTIVE => 'bg-success-50 text-success-700',
      self::SUSPENDED => 'bg-danger-50 text-danger-700',
      default => 'bg-slate-100 text-text-muted',
    };
  }
}