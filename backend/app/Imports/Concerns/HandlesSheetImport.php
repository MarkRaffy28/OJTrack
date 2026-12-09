<?php

namespace App\Imports\Concerns;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Unique;
use Illuminate\Validation\ValidationException;
use Maatwebsite\Excel\Events\BeforeImport;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

trait HandlesSheetImport {
  public array $errors = [];
  public int $importedCount = 0;
  public int $createdCount = 0;
  public int $updatedCount = 0;
  abstract protected function expectedTemplateId(): string;

  protected function validateTemplateMetadata(BeforeImport $event): void {
    $actualId = $event->reader
      ->getDelegate()
      ->getProperties()
      ->getCustomPropertyValue('ojtrack_template_id');

    if ($actualId !== $this->expectedTemplateId()) {
      throw ValidationException::withMessages([
        'file' => 'Invalid file. Please upload the official template downloaded from this page.',
      ]);
    }
  }

  public function registerEvents(): array {
    return [
      BeforeImport::class => fn(BeforeImport $event) => $this->validateTemplateMetadata($event),
    ];
  }

  /**
   * Validates all rows, aborts atomically on any failure, skips DB on dryRun,
   * and executes $persist inside a DB transaction.
   */
  protected function processSheetRows(
    Collection $rows,
    callable $mapRow,
    callable|string $rules,
    callable $persist,
    array $uniqueFields = [],
    bool $dryRun = false,
    ?callable $shouldSkip = null,
    ?string $identifierField = null,
  ): void {
    $validPayloads = [];
    $seen = [];

    $firstUnique = $uniqueFields[0] ?? null;
    $identifierField ??= \is_array($firstUnique) ? ($firstUnique[0] ?? 'id') : ($firstUnique ?? 'id');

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
          $fields = (array) $field;
          $values = array_map(fn(string $f) => $data[$f] ?? null, $fields);

          // Skip when any part of the key is missing; required rules report that.
          if (\in_array(null, $values, true) || \in_array('', $values, true)) {
            continue;
          }

          $label = implode(' + ', $fields);
          $hash = implode("\0", array_map('strval', $values));

          if (isset($seen[$label][$hash])) {
            $message = \count($fields) === 1
              ? "Duplicate {$label} '{$values[0]}' in spreadsheet."
              : "Duplicate {$label} combination in spreadsheet.";

            $validator->errors()->add($fields[0], $message);
          }

          $seen[$label][$hash] = true;
        }
      });

      if ($validator->fails()) {
        $this->errors[] = [
          'row' => $excelRow,
          'identifier' => $data[$identifierField] ?? 'N/A',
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
      $this->importedCount = \count($validPayloads);
      return;
    }

    DB::transaction(function () use ($validPayloads, $persist) {
      $this->importedCount = $persist(collect($validPayloads));
    });
  }

  /**
   * Remove the unique rule for one field (used in 'create' mode, where existing
   * records are skipped instead of failing). Only touches rule objects and
   * "unique:" strings inside array rule sets.
   */
  protected function withoutUniqueRule(array $rules, string $field): array {
    $rules[$field] = array_values(array_filter(
      (array) ($rules[$field] ?? []),
      fn($rule) => !($rule instanceof Unique)
      && (!\is_string($rule) || !str_starts_with($rule, 'unique:'))
    ));

    return $rules;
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