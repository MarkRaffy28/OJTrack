<?php

namespace App\Constants;

class AttendanceConstants {
  public const TIMEZONE = 'Asia/Manila';

  public const DEFAULT_MORNING_IN_HOUR = 8;
  public const DEFAULT_MORNING_IN_MINUTE = 0;
  public const DEFAULT_MORNING_IN_TIME = '08:00:00';
  public const DEFAULT_MORNING_IN_LABEL = '8:00 AM';

  public const DEFAULT_MORNING_OUT_HOUR = 12;
  public const DEFAULT_MORNING_OUT_MINUTE = 0;
  public const DEFAULT_MORNING_OUT_TIME = '12:00:00';
  public const DEFAULT_MORNING_OUT_LABEL = '12:00 PM';

  public const DEFAULT_AFTERNOON_IN_HOUR = 13;
  public const DEFAULT_AFTERNOON_IN_MINUTE = 0;
  public const DEFAULT_AFTERNOON_IN_TIME = '13:00:00';
  public const DEFAULT_AFTERNOON_IN_LABEL = '1:00 PM';

  public const DEFAULT_AFTERNOON_OUT_HOUR = 17;
  public const DEFAULT_AFTERNOON_OUT_MINUTE = 0;
  public const DEFAULT_AFTERNOON_OUT_TIME = '17:00:00';
  public const DEFAULT_AFTERNOON_OUT_LABEL = '5:00 PM';

  public const DEFAULT_OVERTIME_CUTOFF_HOUR = 17;
  public const DEFAULT_OVERTIME_CUTOFF_MINUTE = 30;
  public const DEFAULT_OVERTIME_CUTOFF_TIME = '17:30:00';
  public const DEFAULT_OVERTIME_CUTOFF_LABEL = '5:30 PM';

  public const FLAGS = [
    'morning_in' => 1 << 0,
    'morning_out' => 1 << 1,
    'afternoon_in' => 1 << 2,
    'afternoon_out' => 1 << 3,

    'morning_in_verified' => 1 << 4,
    'morning_out_verified' => 1 << 5,
    'afternoon_in_verified' => 1 << 6,
    'afternoon_out_verified' => 1 << 7,
  ];

  public const MINUTES_PER_HOUR = 60.0;
  public const HOURS_PRECISION = 2;

  public const QR_WINDOW_SECONDS = 60;
  public const DEFAULT_PER_PAGE = 10;
}
