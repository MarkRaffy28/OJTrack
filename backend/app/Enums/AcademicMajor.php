<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum AcademicMajor: string {
  use HasOptions;

  case WMD = 'Web and Mobile Development';
  case CSN = 'Cybersecurity and Networking';
  case BDA = 'Business and Data Analytics';
}