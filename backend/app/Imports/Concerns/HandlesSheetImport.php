<?php

namespace App\Imports\Concerns;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

trait HandlesSheetImport {
  public array $errors = [];
  public int $importedCount = 0;

  /**
   * Validates all rows, aborts atomically on any failure, skips DB on dryRun,
   * and executes $persist inside a DB transaction.
   *
   * @param Collection $rows
   * @param callable $mapRow fn(Collection $row): array
   * @param callable|string $rules FormRequest class-string or fn(array $data): array
   * @param callable $persist fn(Collection $validPayloads): int  Returns imported count
   * @param array $uniqueFields Columns checked for duplicates within the spreadsheet
   * @param bool $dryRun
   */
  protected function processSheetRows(
    Collection $rows,
    callable $mapRow,
    callable|string $rules,
    callable $persist,
    array $uniqueFields = [],
    bool $dryRun = false,
    ?callable $shouldSkip = null,
  ): void {
    $validPayloads = [];
    $seen = array_fill_keys($uniqueFields, []);

    foreach ($rows as $index => $row) {
      if ($this->isRowBlank($row)) {
        continue;
      }

      $excelRow = $index + 2;
      $data = $mapRow($row);

      if ($shouldSkip && $shouldSkip($data)) {
        continue;
      }

      $ruleSet = $this->resolveRuleSet($rules, $data);

      $validator = Validator::make(
        $data,
        $ruleSet['rules'],
        $ruleSet['messages'],
        $ruleSet['attributes']
      );

      $validator->after(function ($validator) use ($data, $uniqueFields, &$seen) {
        foreach ($uniqueFields as $field) {
          $value = $data[$field] ?? null;

          if (!empty($value)) {
            if (isset($seen[$field][$value])) {
              $validator->errors()->add($field, "Duplicate {$field} '{$value}' in spreadsheet.");
            }
            $seen[$field][$value] = true;
          }
        }
      });

      if ($validator->fails()) {
        $this->errors[] = [
          'row' => $excelRow,
          'identifier' => $data[$uniqueFields[0] ?? 'id'] ?? 'N/A',
          'messages' => $validator->errors()->all(),
        ];
        continue;
      }

      $validPayloads[] = $data;
    }

    if (!empty($this->errors)) {
      session()->flash('import_errors', $this->errors);

      throw ValidationException::withMessages([
        'file' => ['Import failed. Please fix the errors and re-upload your file.'],
      ]);
    }

    if (empty($validPayloads)) {
      throw ValidationException::withMessages([
        'file' => ['The uploaded file does not contain any valid rows.'],
      ]);
    }

    if ($dryRun) {
      $this->importedCount = count($validPayloads);
      return;
    }

    DB::transaction(function () use ($validPayloads, $persist) {
      $this->importedCount = $persist(collect($validPayloads));
    });
  }

  protected function cleanCell(Collection $row, string $key): ?string {
    return isset($row[$key]) && trim((string) $row[$key]) !== ''
      ? trim((string) $row[$key])
      : null;
  }

  protected function parseBoolean(mixed $value, ?bool $default = null): bool|string|null {
    if ($value === null || trim((string) $value) === '') {
      return $default;
    }

    if (\is_bool($value)) {
      return $value;
    }

    return match (strtolower(trim((string) $value))) {
      '1', 'true', 'yes', 'y' => true,
      '0', 'false', 'no', 'n' => false,
      default => trim((string) $value),
    };
  }

  protected function parseExcelDate(mixed $value): ?string {
    if ($value === null || trim((string) $value) === '') {
      return null;
    }

    if (is_numeric($value)) {
      return ExcelDate::excelToDateTimeObject((float) $value)->format('Y-m-d');
    }

    try {
      return Carbon::parse((string) $value)->format('Y-m-d');
    } catch (\Throwable) {
      return (string) $value;
    }
  }

  protected function parseExcelTime(mixed $value, string $format = 'H:i'): ?string {
    if ($value === null || trim((string) $value) === '') {
      return null;
    }

    if (is_numeric($value)) {
      return ExcelDate::excelToDateTimeObject((float) $value)->format($format);
    }

    try {
      return Carbon::parse((string) $value)->format($format);
    } catch (\Throwable) {
      return trim((string) $value);
    }
  }

  protected function isRowBlank(Collection $row): bool {
    return $row->filter(function ($val): bool {
      $trimmed = trim((string) $val);

      return $trimmed !== '' && !\str_starts_with($trimmed, '=');
    })->isEmpty();
  }

  private function resolveRuleSet(callable|string $rules, array $data): array {
    if (is_string($rules) && is_subclass_of($rules, FormRequest::class)) {
      $formRequest = new $rules();
      $formRequest->merge($data);

      return [
        'rules' => $formRequest->rules(),
        'messages' => $formRequest->messages(),
        'attributes' => $formRequest->attributes(),
      ];
    }

    $resolved = $rules($data);

    return [
      'rules' => $resolved['rules'] ?? $resolved,
      'messages' => $resolved['messages'] ?? [],
      'attributes' => $resolved['attributes'] ?? [],
    ];
  }
}