<?php

namespace App\Http\Middleware;

use App\Http\Resources\AppVersionResource;
use App\Models\AppVersion;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSupportedAppVersion {
  public function handle(Request $request, Closure $next): Response {
    // Skip web and version-check endpoint.
    if (
      $request->header('X-Platform') === 'web' ||
      $request->is('api/app/version')
    ) {
      return $next($request);
    }

    $release = AppVersion::current();

    if (!$release || !$this->isOutdated($request, $release)) {
      return $next($request);
    }

    return $this->updateRequired();
  }

  private function isOutdated(Request $request, AppVersion $release): bool {
    $version = $request->header('X-App-Version');
    $build = $request->header('X-App-Build');
    $platform = $request->header('X-Platform');

    if (
      !$version ||
      !$build ||
      $platform !== 'android' ||
      !preg_match('/^\d+\.\d+\.\d+$/', $version) ||
      !is_numeric($build)
    ) {
      return true;
    }

    return (
      $release->minimum_version &&
      version_compare($version, $release->minimum_version, '<')
    ) || (
      $release->minimum_build !== null &&
      (int) $build < $release->minimum_build
    );
  }

  private function updateRequired() {
    return response()->json([
      'code' => 'APP_UPDATE_REQUIRED',
      'message' => 'Your application version is no longer supported.',
      'data' => new AppVersionResource(AppVersion::current()),
    ], 426);
  }
}
