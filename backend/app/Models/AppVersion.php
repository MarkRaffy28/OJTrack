<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $latest_version
 * @property int $latest_build
 * @property string $minimum_version
 * @property int $minimum_build
 * @property string $web_url
 * @property string|null $download_url
 * @property string|null $release_notes
 * @property bool $is_active
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereDownloadUrl($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereIsActive($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereLatestBuild($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereLatestVersion($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereMinimumBuild($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereMinimumVersion($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereReleaseNotes($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AppVersion whereWebUrl($value)
 * @mixin \Eloquent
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