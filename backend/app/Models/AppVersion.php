<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @mixin IdeHelperAppVersion
 */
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
   * Retrieve the currently active release.
   */
  public static function current(): ?self {
    return static::where('is_active', true)->latest('id')->first();
  }

  /**
   * Retrieve the download URL of the latest release with an available APK.
   */
  public static function availableDownloadUrl(): ?string {
    return static::whereNotNull('download_url')
      ->where('download_url', '!=', '')
      ->latest('id')
      ->value('download_url');
  }
} 