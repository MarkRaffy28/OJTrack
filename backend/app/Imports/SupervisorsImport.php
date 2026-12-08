<?php

namespace App\Imports;

use App\Enums\AccountStatus;
use App\Enums\UserRole;
use App\Http\Requests\Web\UserRequest;
use App\Imports\Concerns\HandlesSheetImport;
use App\Models\Office;
use App\Models\SupervisorDetail;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Unique;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithCalculatedFormulas;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class SupervisorsImport implements
  ToCollection,
  WithHeadingRow,
  WithMultipleSheets,
  SkipsEmptyRows,
  WithCalculatedFormulas {
  use HandlesSheetImport;

  /** @var array<string, int> Map of lowercase office name => office ID */
  private array $officeIdMap = [];

  public function __construct(
    public string $mode = 'create', // 'create' | 'update' | 'upsert'
    public bool $dryRun = false,
  ) {
  }

  public function sheets(): array {
    return ['Supervisors' => $this];
  }

  public function collection(Collection $rows): void {
    // Preload office names -> IDs once (case-insensitive lookup)
    $this->officeIdMap = Office::pluck('id', 'name')
      ->mapWithKeys(fn(int $id, string $name) => [mb_strtolower(trim($name)) => $id])
      ->all();

    $existingCodes = User::whereIn('user_id', $rows->pluck('user_id')->filter())
      ->pluck('user_id')
      ->flip();

    $this->processSheetRows(
      rows: $rows,
      mapRow: fn(Collection $row) => $this->normalizeRow($row),
      rules: fn(array $data) => $this->buildRules($data),
      persist: fn(Collection $validPayloads) => $this->persistSupervisors($validPayloads),
      uniqueFields: ['user_id', 'username', 'email'],
      dryRun: $this->dryRun,
      shouldSkip: fn(array $data) => match ($this->mode) {
        'create' => $existingCodes->has($data['user_id']),
        'update' => !$existingCodes->has($data['user_id']),
        default => false,
      },
    );
  }

  protected function summarizeDryRun(Collection $validPayloads): array {
    $allCodes = $validPayloads->pluck('user_id')->filter()->all();

    $existingCodes = User::whereIn('user_id', $allCodes)
      ->pluck('user_id')
      ->flip();

    $create = 0;
    $update = 0;
    $skip = 0;

    foreach ($validPayloads as $supervisor) {
      $exists = $existingCodes->has($supervisor['user_id']);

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
    $existingUser = !empty($data['user_id'])
      ? User::where('user_id', $data['user_id'])->first()
      : null;

    $formRequest = new UserRequest();
    $formRequest->merge($data);

    // Let $this->route('user')?->id inside UserRequest resolve to the existing user's ID
    if ($existingUser && $this->mode !== 'create') {
      $formRequest->setRouteResolver(fn() => new class ($existingUser) {
        public function __construct(private User $user) {}
          public function parameter(string $name, mixed $default = null): mixed {
            return $name === 'user' ? $this->user : $default;
          }
        });
    }

    // In 'update' mode, require the supervisor record to already exist
    if ($this->mode === 'update' && !$existingUser) {
      return [
        'rules' => [
          'user_id' => ['required', 'exists:users,user_id'],
        ],
        'messages' => [
          'user_id.exists' => "Supervisor ID '{$data['user_id']}' was not found.",
        ],
        'attributes' => $formRequest->attributes(),
      ];
    }

    $rules = $formRequest->rules();

    // In 'create' mode, skip existing records instead of failing unique validation
    if ($this->mode === 'create') {
      foreach (['user_id', 'username', 'email'] as $field) {
        $rules[$field] = array_values(array_filter(
          (array) ($rules[$field] ?? []),
          fn($rule) => !($rule instanceof Unique)
          && (!is_string($rule) || !str_starts_with($rule, 'unique:'))
        ));
      }
    }

    return [
      'rules' => $rules,
      'messages' => [
        ...$formRequest->messages(),
        'office_id.exists' => "The selected office '{$data['office']}' does not exist.",
      ],
      'attributes' => [
        ...$formRequest->attributes(),
        'office_id' => 'office',
      ],
    ];
  }

  private function persistSupervisors(Collection $validPayloads): int {
    $now = now();
    $defaultPreActivatedHash = Hash::make(config("ojt.pre_activated_account.default_password"));
    $totalProcessed = 0;

    $allCodes = $validPayloads->pluck('user_id')->filter()->all();
    $existingUsers = User::whereIn('user_id', $allCodes)
      ->get()
      ->keyBy('user_id');

    $usersToInsert = [];
    $detailsBySupervisorCode = [];

    foreach ($validPayloads as $supervisor) {
      $supervisorCode = $supervisor['user_id'];
      $existingUser = $existingUsers->get($supervisorCode);

      if ($this->mode === 'create' && $existingUser) {
        continue;
      }

      if ($this->mode === 'update' && !$existingUser) {
        continue;
      }

      $rawPassword = $supervisor['password'];

      $hashedPassword = ($supervisor['status'] === AccountStatus::PRE_ACTIVATED->value && empty($rawPassword))
        ? $defaultPreActivatedHash
        : (!empty($rawPassword) ? Hash::make($rawPassword) : null);

      $userAttributes = [
        'username' => $supervisor['username'],
        'first_name' => $supervisor['first_name'],
        'middle_name' => $supervisor['middle_name'],
        'last_name' => $supervisor['last_name'],
        'extension_name' => $supervisor['extension_name'],
        'birth_date' => $supervisor['birth_date'],
        'gender' => $supervisor['gender'],
        'home_address' => $supervisor['home_address'],
        'present_address' => $supervisor['present_address'],
        'contact_number' => $supervisor['contact_number'],
        'email' => $supervisor['email'],
        'status' => $supervisor['status'],
      ];

      if ($hashedPassword !== null) {
        $userAttributes['password'] = $hashedPassword;
      }

      if ($existingUser) {
        $existingUser->update($userAttributes);

        SupervisorDetail::updateOrCreate(
          ['user_id' => $existingUser->id],
          [
            'office_id' => $supervisor['office_id'],
            'position' => $supervisor['position'],
          ]
        );

        $totalProcessed++;
      } else {
        $usersToInsert[] = [
          'profile_picture' => null,
          'user_id' => $supervisorCode,
          'role' => UserRole::SUPERVISOR->value,
          'created_at' => $now,
          'updated_at' => $now,
          ...$userAttributes,
          'password' => $hashedPassword,
        ];

        $detailsBySupervisorCode[$supervisorCode] = [
          'office_id' => $supervisor['office_id'],
          'position' => $supervisor['position'],
          'created_at' => $now,
          'updated_at' => $now,
        ];
      }
    }

    if (!empty($usersToInsert)) {
      User::insert($usersToInsert);

      $userPkMap = User::whereIn('user_id', array_keys($detailsBySupervisorCode))
        ->pluck('id', 'user_id');

      $supervisorDetailsBatch = [];

      foreach ($userPkMap as $supervisorCode => $userTableId) {
        $supervisorDetailsBatch[] = [
          'user_id' => $userTableId,
          ...$detailsBySupervisorCode[$supervisorCode],
        ];
      }

      if (!empty($supervisorDetailsBatch)) {
        SupervisorDetail::insert($supervisorDetailsBatch);
      }

      $totalProcessed += count($usersToInsert);
    }

    return $totalProcessed;
  }

  private function normalizeRow(Collection $row): array {
    $officeName = $this->cleanCell($row, 'office');

    $officeId = $officeName !== null
      ? ($this->officeIdMap[mb_strtolower($officeName)] ?? $officeName)
      : null;

    return [
      'role' => UserRole::SUPERVISOR->value,
      'user_id' => $this->cleanCell($row, 'user_id'),
      'username' => $this->cleanCell($row, 'username'),
      'password' => $this->cleanCell($row, 'password'),
      'status' => $this->cleanCell($row, 'status'),
      'first_name' => $this->cleanCell($row, 'first_name'),
      'middle_name' => $this->cleanCell($row, 'middle_name'),
      'last_name' => $this->cleanCell($row, 'last_name'),
      'extension_name' => $this->cleanCell($row, 'extension_name'),
      'birth_date' => $this->parseExcelDate($row['birth_date'] ?? null),
      'gender' => $this->cleanCell($row, 'gender'),
      'home_address' => $this->cleanCell($row, 'home_address'),
      'present_address' => $this->cleanCell($row, 'present_address'),
      'contact_number' => $this->cleanCell($row, 'contact_number'),
      'email' => $this->cleanCell($row, 'email'),
      'office' => $officeName,
      'office_id' => $officeId,
      'position' => $this->cleanCell($row, 'position'),
    ];
  }
}