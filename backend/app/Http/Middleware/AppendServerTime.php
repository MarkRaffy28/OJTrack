<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AppendServerTime {
  /**
   * Handle an incoming request.
   *
   * @param  Closure(Request): (Response)  $next
   */
  public function handle(Request $request, Closure $next): Response {
    $response = $next($request);

    $response->headers->set(
      'X-Server-Time',
      now()->toIso8601String()
    );

    return $response;
  }
}
