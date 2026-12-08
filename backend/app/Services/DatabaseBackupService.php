<?php

namespace App\Services;

use App\Constants\BackupConstants;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\Process\Process;
use Throwable;

class DatabaseBackupService {
  private const DIRECTORY = BackupConstants::DIRECTORY;

  public function create(bool $automatic = false): string {
    $connection = config('database.default');
    $timestamp = now()->format('Y-m-d_H-i-s');
    $prefix = $automatic ? 'automatic_database_' : 'database_';

    if (in_array($connection, ['sqlite'], true)) {
      $source = config("database.connections.{$connection}.database");

      if ($source === ':memory:' || !is_file($source)) {
        throw new RuntimeException('The SQLite database file could not be found.');
      }

      $name = self::DIRECTORY . "/{$prefix}{$timestamp}.sqlite";

      return $this->writeToAvailableDisks($name, fn() => fopen($source, 'rb'));
    }

    if (!in_array($connection, ['mysql', 'mariadb'], true)) {
      throw new RuntimeException("Backups are not supported for the {$connection} database driver.");
    }

    $name = self::DIRECTORY . "/{$prefix}{$timestamp}.sql";
    $temporaryPath = tempnam(sys_get_temp_dir(), 'ojtrack-backup-');

    if ($temporaryPath === false) {
      throw new RuntimeException('The database backup could not be created.');
    }

    $database = config("database.connections.{$connection}");
    $environment = getenv();

    if (($database['password'] ?? '') !== '') {
      $environment['MYSQL_PWD'] = $database['password'];
    }

    $process = new Process([
      env('MYSQLDUMP_BINARY', 'mysqldump'),
      '--protocol=TCP',
      '--host=' . $database['host'],
      '--port=' . $database['port'],
      '--user=' . $database['username'],
      '--single-transaction',
      '--complete-insert',
      '--routines',
      '--triggers',
      '--result-file=' . $temporaryPath,
      $database['database'],
    ], base_path(), $environment);

    $process->setTimeout(300);
    $process->run();

    if (!$process->isSuccessful()) {
      @unlink($temporaryPath);

      throw new RuntimeException(trim($process->getErrorOutput()) ?: 'The database backup could not be created.');
    }

    try {
      return $this->writeToAvailableDisks($name, fn() => fopen($temporaryPath, 'rb'));
    } finally {
      @unlink($temporaryPath);
    }
  }

  private function writeToAvailableDisks(string $name, callable $streamFactory): string {
    $successful = [];

    foreach (['b2', 'local'] as $diskName) {
      $handle = null;

      try {
        $handle = $streamFactory();

        if ($handle === false || !Storage::disk($diskName)->put($name, $handle)) {
          throw new RuntimeException('The backup file could not be written.');
        }

        $successful[] = $diskName;
      } catch (Throwable $exception) {
        Log::warning('Database backup copy failed.', ['disk' => $diskName, 'path' => $name, 'error' => $exception->getMessage()]);
      } finally {
        if (is_resource($handle))
          fclose($handle);
      }
    }
    if ($successful === [])
      throw new RuntimeException('The database backup could not be created.');

    return "{$successful[0]}:{$name}";
  }

  private function splitQualifiedPath(string $qualifiedPath): array {
    $separator = strpos($qualifiedPath, ':');

    return $separator === false
      ? ['b2', $qualifiedPath]
      : [substr($qualifiedPath, 0, $separator), substr($qualifiedPath, $separator + 1)];
  }

  public function restore(string $path): void {
    $connection = config('database.default');
    $database = config("database.connections.{$connection}");

    [$diskName, $storagePath] = $this->splitQualifiedPath($path);

    $disk = Storage::disk($diskName);
    $handle = $disk->readStream($storagePath);

    if ($handle === false) {
      throw new RuntimeException('The backup file could not be opened.');
    }

    if ($connection === 'sqlite') {
      if (!str_ends_with(strtolower($storagePath), '.sqlite')) {
        fclose($handle);

        throw new RuntimeException('SQLite restore files must use the .sqlite extension.');
      }

      $temporaryPath = tempnam(sys_get_temp_dir(), 'ojtrack-restore-');
      if ($temporaryPath === false) {
        fclose($handle);

        throw new RuntimeException('The SQLite restore file could not be prepared.');
      }

      $temporaryHandle = fopen($temporaryPath, 'wb');
      $copied = $temporaryHandle !== false && stream_copy_to_stream($handle, $temporaryHandle) !== false;

      if (is_resource($temporaryHandle)) {
        fclose($temporaryHandle);
      }

      fclose($handle);

      if (!$copied || !copy($temporaryPath, $database['database'])) {
        @unlink($temporaryPath);

        throw new RuntimeException('The SQLite database could not be restored.');
      }

      @unlink($temporaryPath);

      return;
    }

    if (!in_array($connection, ['mysql', 'mariadb'], true)) {
      fclose($handle);

      throw new RuntimeException("Backups are not supported for the {$connection} database driver.");
    }

    try {
      $environment = getenv();

      if (($database['password'] ?? '') !== '') {
        $environment['MYSQL_PWD'] = $database['password'];
      }

      $process = new Process([
        env('MYSQL_BINARY', 'mysql'),
        '--protocol=TCP',
        '--host=' . $database['host'],
        '--port=' . $database['port'],
        '--user=' . $database['username'],
        $database['database'],
      ], base_path(), $environment);

      $process->setInput($handle);
      $process->setTimeout(300);
      $process->run();

      if (!$process->isSuccessful()) {
        throw new RuntimeException(trim($process->getErrorOutput()) ?: 'The database backup could not be restored.');
      }

    } finally {
      fclose($handle);
    }
  }

  public function all(): array {
    $files = [];

    foreach (['b2', 'local'] as $diskName) {
      try {
        $disk = Storage::disk($diskName);

        foreach ($disk->files(self::DIRECTORY) as $file) {
          if (!preg_match('/\.(sql|sqlite)$/i', $file)) continue;

          $files[] = [
            'path' => "{$diskName}:{$file}",
            'name' => basename($file),
            'size' => $disk->size($file),
            'created_at' => $disk->lastModified($file),
            'disk' => $diskName,
          ];
        }
      } catch (Throwable $exception) {
        Log::warning('Could not list database backups.', ['disk' => $diskName, 'error' => $exception->getMessage()]);
      }
    }
    return collect($files)->sortByDesc('created_at')->values()->all();
  }

  public function delete(string $path): void {
    [$diskName, $storagePath] = $this->splitQualifiedPath($path);

    if (!Storage::disk($diskName)->delete($storagePath)) {
      throw new RuntimeException('The database backup could not be deleted.');
    }
  }

  public function pruneAutomatic(string $interval): void {
    $limit = match ($interval) {
      'hourly' => 50,
      'daily' => 7,
      default => null,
    };

    if ($limit === null) return;

    $groups = collect($this->all())
      ->filter(fn(array $backup) => str_starts_with($backup['name'], 'automatic_database_'))
      ->groupBy('name')
      ->sortByDesc(fn($copies) => $copies->max('created_at'));
      
    foreach ($groups->slice($limit) as $copies) {
      foreach ($copies as $copy) {
        try {
          $this->delete($copy['path']);
        } catch (Throwable $exception) {
          Log::warning('Could not prune automatic database backup.', ['path' => $copy['path'], 'error' => $exception->getMessage()]);
        }
      }
    }
  }
}
