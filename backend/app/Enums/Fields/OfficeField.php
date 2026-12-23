<?php

namespace App\Enums\Fields;

enum OfficeField: string {
  case NAME = 'name';
  case ADDRESS = 'address';
  case CONTACT_EMAIL = 'contact_email';
  case CONTACT_PHONE = 'contact_phone';
  case MORNING_IN = 'morning_in';
  case MORNING_OUT = 'morning_out';
  case AFTERNOON_IN = 'afternoon_in';
  case AFTERNOON_OUT = 'afternoon_out';
  case OVERTIME_CUTOFF = 'overtime_cutoff';
  case OVERTIME_MINUTES = 'overtime_minutes';
  case ALLOW_SATURDAY_ATTENDANCE = 'allow_saturday_attendance';
  case ALLOW_SUNDAY_ATTENDANCE = 'allow_sunday_attendance';
}
