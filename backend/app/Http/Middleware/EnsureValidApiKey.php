<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureValidApiKey {
  public function handle(Request $request, Closure $next): Response {
    $configuredKey = (string) config('api.key');
    $providedKey = (string) $request->header('X-API-Key');

    if (
      $configuredKey === '' ||
      $providedKey === '' ||
      !hash_equals($configuredKey, $providedKey)
    ) {
      return response()->json([
        'code' => 'INVALID_API_KEY',
        'message' => 'Invalid API key.',
      ], 401);
    }

    return $next($request);
  }
}
