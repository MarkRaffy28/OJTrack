<?php

namespace App\Constants;

class AttendanceConstants {
  public const TIMEZONE = 'Asia/Manila';

  public const DEFAULT_MORNING_IN_HOUR = 7;
  public const DEFAULT_MORNING_IN_MINUTE = 30;
  public const DEFAULT_MORNING_IN_TIME = '07:30:00';
  public const DEFAULT_MORNING_IN_LABEL = '7:30 AM';

  public const DEFAULT_AFTERNOON_OUT_HOUR = 17;
  public const DEFAULT_AFTERNOON_OUT_MINUTE = 30;
  public const DEFAULT_AFTERNOON_OUT_TIME = '17:30:00';

  public const MINUTES_PER_HOUR = 60.0;
  public const HOURS_PRECISION = 2;

  public const QR_WINDOW_SECONDS = 60;
  public const DEFAULT_PER_PAGE = 10;
}
