<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum OjtTerm: string {
  use HasOptions;

  case FIRST = '1st';
  case SECOND = '2nd';
  case SUMMER = 'Summer';
}