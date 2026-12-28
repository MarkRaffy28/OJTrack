<?php

return [
  'paths' => ['api/*', 'reports/*', 'sanctum/csrf-cookie'],
  'allowed_methods' => ['*'],
  'allowed_origins' => ['*'],
  'allowed_origins_patterns' => [],
  'allowed_headers' => ['*'],
  'exposed_headers' => ['X-Server-Time'],
  'max_age' => 0,
  'supports_credentials' => false,
];
