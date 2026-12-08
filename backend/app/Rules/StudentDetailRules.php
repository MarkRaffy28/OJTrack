<?php

namespace App\Rules;

use App\Enums\AcademicMajor;
use App\Enums\AcademicProgram;
use Illuminate\Validation\Rule;

class StudentDetailRules {
  public static function year(?bool $required = true): array {
    return [
      $required ? "required" : "nullable",
      'integer',
      'min:1',
      'max:5'
    ];
  }

  public static function program(?bool $required = true): array {
    return [
      $required ? "required" : "nullable",
      'string',
      'max:100'
    ];
  }

  public static function major(?bool $required = true, ?string $program = null): array {
    $allowedMajors = AcademicProgram::tryFrom((string) $program)?->majors()
      ?? AcademicMajor::cases();

    return [
      $required ? 'required' : 'nullable',
      'string',
      'max:100',
      Rule::in(array_column($allowedMajors, 'value')),
    ];
  }

  public static function section(?bool $required = true): array {
    return [
      $required ? "required" : "nullable",
      'string',
      'max:10'
    ];
  }
}
