<?php

namespace App\Http\Resources;

use App\Models\AppVersion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AppVersionResource extends JsonResource {
  public static $wrap = null;
  
  public function toArray(Request $request): array {

    if ($this->resource === null) {
      return [
        'latestVersion' => "1.0.0",
        'latestBuild' => 1,
        'minimumVersion' => "1.0.0",
        'minimumBuild' => 1,
        'webUrl' => config('app_version.web_url'),
        'latestDownloadUrl' => config('app_version.download_url'),
        'availableDownloadUrl' => AppVersion::availableDownloadUrl() ?? config('app_version.download_url'),
        'releaseNotes' => "",
      ];
    }

    return [
      'latestVersion' => $this->latest_version,
      'latestBuild' => (int) $this->latest_build,
      'minimumVersion' => $this->minimum_version,
      'minimumBuild' => (int) $this->minimum_build,
      'webUrl' => $this->web_url,
      'latestDownloadUrl' => $this->download_url,
      'availableDownloadUrl' => $this->download_url ?: AppVersion::availableDownloadUrl(),
      'releaseNotes' => $this->release_notes,
    ];
  }
}
