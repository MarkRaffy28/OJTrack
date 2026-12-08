<?php

namespace App\Enums;

use App\Traits\HasOptions;

enum AcademicProgram: string {
  use HasOptions;

  case BSIT = 'BS Information Technology';
  case BSIS = 'BS Information Systems';

  /**
   * @return array<int, AcademicMajor>
   */
  public function majors(): array {
    return match ($this) {
      self::BSIT => [AcademicMajor::WMD, AcademicMajor::CSN],
      self::BSIS => [AcademicMajor::BDA],
    };
  }

  /**
   * @return array<string, array<int, array{label: string, value: string}>>
   */
  public static function majorOptionsMap(): array {
    return collect(self::cases())
      ->mapWithKeys(fn(self $program) => [
        $program->value => AcademicMajor::options($program->majors()),
      ])
      ->all();
  }
}