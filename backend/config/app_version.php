<?php

return [
  'latest_version' => json_decode(
    file_get_contents(base_path('composer.json')),
    true
  )['version'] ?? '1.0.0',

  'latest_build' => 4,

  'minimum_version' => '1.4.0',
  'minimum_build' => 4,

  'web_url' => 'https://web.ojtrack.online',
  'download_url' => 'https://web.ojtrack.online/downloads/ojtrack.apk',

  'release_notes' => 'Bug fixes and improvements.',
];