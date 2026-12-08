<?php

namespace App\Traits;

use BackedEnum;

/**
 * @property-read string $name
 * @property-read int|string $value
 *
 * @method static static[] cases()
 */
trait HasOptions {
  public function label(): string {
    return $this instanceof BackedEnum
      ? (string) $this->value
      : $this->name;
  }

  public static function options(?array $only = null): array {
    return collect(static::cases())
      ->when(
        $only !== null,

        fn($cases) => $cases->filter(function ($case) use ($only) {
          $raw = $case instanceof BackedEnum ? $case->value : $case->name;

          return \in_array($case, $only, true) || \in_array($raw, $only, true);
        })
      )
      ->map(fn($case) => [
        'label' => $case->label(),
        'value' => $case instanceof BackedEnum ? $case->value : $case->name,
      ])
      ->values()
      ->all();
  }
}