<?php

namespace App\Imports;

use App\Http\Requests\Web\OfficeRequest;
use App\Imports\Concerns\HandlesSheetImport;
use App\Models\Office;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rules\Unique;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithCalculatedFormulas;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class OfficesImport implements
  ToCollection,
  WithHeadingRow,
  WithMultipleSheets,
  SkipsEmptyRows,
  WithCalculatedFormulas {
  use HandlesSheetImport;

  public function __construct(
    public string $mode = 'create',
    public bool $dryRun = false,
  ) {
  }

  public function sheets(): array {
    return ['Offices' => $this];
  }

  public function collection(Collection $rows): void {
    $this->processSheetRows(
      rows: $rows,
      mapRow: fn(Collection $row) => $this->normalizeRow($row),
      rules: fn(array $data) => $this->buildRules($data),
      persist: fn(Collection $validPayloads) => $this->persistOffices($validPayloads),
      uniqueFields: ['name'],
      dryRun: $this->dryRun,
    );
  }

  protected function summarizeDryRun(Collection $validPayloads): array {
    $names = $validPayloads->pluck('name')->filter()->all();

    $existingNames = Office::whereIn('name', $names)
      ->pluck('name')
      ->flip();

    $create = 0;
    $update = 0;
    $skip = 0;

    foreach ($validPayloads as $office) {
      $exists = $existingNames->has($office['name']);

      if ($this->mode === 'create') {
        $exists ? $skip++ : $create++;
      } elseif ($this->mode === 'update') {
        $exists ? $update++ : $skip++;
      } else {
        $exists ? $update++ : $create++;
      }
    }

    return compact('create', 'update', 'skip');
  }

  private function buildRules(array $data): array {
    $existingOffice = !empty($data['name'])
      ? Office::where('name', $data['name'])->first()
      : null;

    $formRequest = new OfficeRequest();
    $formRequest->merge($data);

    if ($existingOffice && $this->mode !== 'create') {
      $formRequest->setRouteResolver(fn() => new class ($existingOffice) {
        public function __construct(private Office $office) {}
          public function parameter(string $name, mixed $default = null): mixed {
            return $name === 'office' ? $this->office : $default;
          }
        });
    }

    $rules = $formRequest->rules();

    if ($this->mode === 'create') {
      $rules['name'] = array_values(array_filter(
        (array) ($rules['name'] ?? []),
        fn($rule) => !($rule instanceof Unique)
        && (!is_string($rule) || !str_starts_with($rule, 'unique:'))
      ));
    }

    // In 'update' mode, require the office record to already exist
    if ($this->mode === 'update' && !$existingOffice) {
      return [
        'rules' => [
          'name' => ['required', 'exists:offices,name'],
        ],
        'messages' => [
          'name.exists' => "Office '{$data['name']}' was not found.",
        ],
        'attributes' => $formRequest->attributes(),
      ];
    }

    return [
      'rules' => $rules,
      'messages' => $formRequest->messages(),
      'attributes' => $formRequest->attributes(),
    ];
  }

  private function persistOffices(Collection $validPayloads): int {
    $now = now();
    $totalProcessed = 0;

    $names = $validPayloads->pluck('name')->filter()->all();
    $existingOffices = Office::whereIn('name', $names)
      ->get()
      ->keyBy('name');

    $officesToInsert = [];

    foreach ($validPayloads as $office) {
      $existing = $existingOffices->get($office['name']);

      if ($this->mode === 'create' && $existing) {
        continue;
      }

      if ($this->mode === 'update' && !$existing) {
        continue;
      }

      $attributes = [
        'name' => $office['name'],
        'address' => $office['address'],
        'contact_email' => $office['contact_email'],
        'contact_phone' => $office['contact_phone'],
        'morning_in' => $office['morning_in'],
        'morning_out' => $office['morning_out'],
        'afternoon_in' => $office['afternoon_in'],
        'afternoon_out' => $office['afternoon_out'],
        'overtime_cutoff' => $office['overtime_cutoff'],
        'allow_saturday_attendance' => (bool) ($office['allow_saturday_attendance'] ?? false),
        'allow_sunday_attendance' => (bool) ($office['allow_sunday_attendance'] ?? false),
      ];

      if ($existing) {
        $existing->update($attributes);
        $totalProcessed++;
      } else {
        $officesToInsert[] = [
          ...$attributes,
          'created_at' => $now,
          'updated_at' => $now,
        ];
      }
    }

    if (!empty($officesToInsert)) {
      Office::insert($officesToInsert);
      $totalProcessed += count($officesToInsert);
    }

    return $totalProcessed;
  }

  private function normalizeRow(Collection $row): array {
    return [
      'name' => $this->cleanCell($row, 'name'),
      'address' => $this->cleanCell($row, 'address'),
      'contact_email' => $this->cleanCell($row, 'contact_email'),
      'contact_phone' => $this->cleanCell($row, 'contact_phone'),
      'morning_in' => $this->parseExcelTime($row['morning_in'] ?? null),
      'morning_out' => $this->parseExcelTime($row['morning_out'] ?? null),
      'afternoon_in' => $this->parseExcelTime($row['afternoon_in'] ?? null),
      'afternoon_out' => $this->parseExcelTime($row['afternoon_out'] ?? null),
      'overtime_cutoff' => $this->parseExcelTime($row['overtime_cutoff'] ?? null),
      'allow_saturday_attendance' => $this->parseBoolean($row['allow_saturday_attendance'] ?? null, false),
      'allow_sunday_attendance' => $this->parseBoolean($row['allow_sunday_attendance'] ?? null, false),
    ];
  }
}