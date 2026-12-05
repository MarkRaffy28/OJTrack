<?php

namespace App\Rules;

class AuthRules {
  public static function identifier(): array {
    return ["required", "string"];
  }

  public static function password(?bool $required = true, ?int $min = 8, ?int $max = 255): array {
    return [
      $required ? "required" : "nullable",
      'string',
      "min:{$min}",
      "max:{$max}"
    ];
  }
  public static function currentPassword(?bool $required = true): array {
    return [
      $required ? "required" : "nullable",
      'string',
      "min:8",
      "max:255"
    ];
  }
  public static function newPassword(?bool $required = true): array {
    return [
      $required ? "required" : "nullable",
      'string',
      "min:8",
      "max:255"
    ];
  }

  public static function confirmPassword(?bool $required = true, string $sameAs = "newPassword"): array {
    return [
      $required ? "required" : "nullable",
      'string',
      "min:8",
      "max:255",
      "same:{$sameAs}"
    ];
  }

  public static function otp(): array {
    return ["required", "digits:6"];
  }
}
