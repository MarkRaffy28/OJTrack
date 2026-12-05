<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder {
  use WithoutModelEvents;

  /**
   * Seed the application's database.
   */
  public function run(): void {
    $this->call([
      OfficeSeeder::class,
      UserSeeder::class,
    ]);

    if (!app()->isProduction()) {
      $this->call(DemoDataSeeder::class);
    }

    foreach ([
      'academic_year' => '2026-2027',
      'term' => '2nd',
      'required_hours' => '600',
      'start_date' => '2026-09-01',
      'end_date' => '2027-05-31',
      'disabled_attendance_dates' => '[]',
      'evaluation_open' => 'true',
      'evaluation_trigger_days' => '7',
      'backup_interval' => 'disabled',
      'report_template_daily' => '',
      'report_template_weekly' => '',
      'report_template_monthly' => '',
      'report_template_terminal' => '',
    ] as $key => $value) {
      DB::table('settings')->updateOrInsert(
        ['setting_key' => $key],
        ['setting_value' => $value, 'updated_at' => now(), 'created_at' => now()],
      );
    }
  }
}
