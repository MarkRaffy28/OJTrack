<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppVersion extends Model {
  public function getFillable(): array {
    return [
      'latest_version',
      'latest_build',
      'minimum_version',
      'minimum_build',
      'web_url',
      'download_url',
      'release_notes',
      'is_active',
    ];
  }

  protected function casts(): array {
    return [
      'latest_build' => 'integer',
      'minimum_build' => 'integer',
      'is_active' => 'boolean',
    ];
  }

  /**
   * Automatically deactivate previous releases when a new one is activated.
   */
  protected static function booted(): void {
    static::saving(function (AppVersion $version) {
      if ($version->is_active && $version->isDirty('is_active')) {
        static::whereKeyNot($version->id)
          ->where('is_active', true)
          ->update(['is_active' => false]);
      }
    });
  }

  /**
   * Retrieve the currently active release.
   */
  public static function current(): ?self {
    return static::where('is_active', true)->latest('id')->first();
  }
}