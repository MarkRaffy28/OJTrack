<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum UserGender: string {
  use HasOptions;

  case MALE = 'Male';
  case FEMALE = 'Female';
  case OTHER = 'Other';
}