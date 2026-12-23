<?php

namespace App\Models;

use App\Enums\SettingKey;
use Illuminate\Database\Eloquent\Model;

/**
 * @mixin IdeHelperSetting
 */
class Setting extends Model {
  public function getFillable(): array {
    return [
      'setting_key',
      'setting_value',
    ];
  }

  protected function casts(): array {
    return [
      'setting_key' => SettingKey::class,
    ];
  }
}
