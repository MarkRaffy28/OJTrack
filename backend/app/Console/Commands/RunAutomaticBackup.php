<?php

namespace App\Console\Commands;

use App\Models\Setting;
use Carbon\Carbon;
use App\Services\DatabaseBackupService;
use Illuminate\Console\Command;

class RunAutomaticBackup extends Command {
  protected $signature = 'backup:automatic';
  protected $description = 'Create a database backup when the configured interval is due';

  public function handle(DatabaseBackupService $backups): int {
    $interval = Setting::query()
      ->where('setting_key', 'backup_interval')
      ->value('setting_value');

    if (!$interval || $interval === 'disabled') return self::SUCCESS;

    $today = Carbon::today(config('app.timezone'));

    $disabledDates = json_decode((string) Setting::query()
      ->where('setting_key', 'disabled_attendance_dates')
      ->value('setting_value'), true);

    if (is_array($disabledDates) && in_array($today->toDateString(), $disabledDates, true)) {
      $this->info("Automatic backups are disabled for {$today->toDateString()}.");

      return self::SUCCESS;
    }

    $latest = collect($backups->all())
      ->first(fn(array $backup) => str_starts_with($backup['name'], 'automatic_database_'));

    $seconds = match ($interval) {
      'hourly' => 3600,
      'daily' => 86400,
      'weekly' => 604800,
      default => null,
    };
    
    if (!$seconds || $latest && $latest['created_at'] > now()->subSeconds($seconds)->timestamp) {
      return self::SUCCESS;
    }

    $path = $backups->create(true);
    $backups->pruneAutomatic($interval);

    $this->info("Created {$path}");
    
    return self::SUCCESS;
  }
}
