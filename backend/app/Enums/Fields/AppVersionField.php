<?php

namespace App\Enums\Fields;

enum AppVersionField: string {
  case LATEST_VERSION = 'latest_version';
  case LATEST_BUILD = 'latest_build';
  case MINIMUM_VERSION = 'minimum_version';
  case MINIMUM_BUILD = 'minimum_build';
  case WEB_URL = 'web_url';
  case DOWNLOAD_URL = 'download_url';
  case RELEASE_NOTES = 'release_notes';
  case IS_ACTIVE = 'is_active';
}
