<?php

namespace App\Imports;

use App\Enums\AccountStatus;
use App\Enums\UserRole;
use App\Http\Requests\Web\UserRequest;
use App\Imports\Concerns\HandlesSheetImport;
use App\Models\EmergencyContact;
use App\Models\StudentDetail;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Unique;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class StudentsImport implements
  ToCollection,
  WithHeadingRow,
  WithMultipleSheets,
  SkipsEmptyRows {
  use HandlesSheetImport;

  public function __construct(
    public string $mode = 'create', // 'create' | 'update' | 'upsert'
    public bool $dryRun = false,
  ) {
  }

  public function sheets(): array {
    return ['Students' => $this];
  }

  public function collection(Collection $rows): void {
    $existingCodes = User::whereIn('user_id', $rows->pluck('user_id')->filter())
      ->pluck('user_id')
      ->flip();

    $this->processSheetRows(
      rows: $rows,
      mapRow: fn(Collection $row) => $this->normalizeRow($row),
      rules: fn(array $data) => $this->buildRules($data),
      persist: fn(Collection $validPayloads) => $this->persistStudents($validPayloads),
      uniqueFields: ['user_id', 'username', 'email'],
      dryRun: $this->dryRun,
      shouldSkip: fn(array $data) => match ($this->mode) {
        'create' => $existingCodes->has($data['user_id']),
        'update' => !$existingCodes->has($data['user_id']),
        default => false,
      },
    );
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

    // In 'update' mode, require the student record to already exist
    if ($this->mode === 'update' && !$existingUser) {
      return [
        'rules' => [
          'user_id' => ['required', 'exists:users,user_id'],
        ],
        'messages' => [
          'user_id.exists' => "Student ID '{$data['user_id']}' was not found.",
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

  private function persistStudents(Collection $validPayloads): int {
    $now = now();
    $defaultPreActivatedHash = Hash::make(config("ojt.pre_activated_account.default_password"));
    $totalProcessed = 0;

    // Fetch all existing users matching the spreadsheet's student codes in one query
    $allCodes = $validPayloads->pluck('user_id')->filter()->all();
    $existingUsers = User::whereIn('user_id', $allCodes)
      ->get()
      ->keyBy('user_id');

    foreach ($validPayloads->groupBy('section') as $section => $sectionStudents) {
      $usersToInsert = [];
      $detailsByStudentCode = [];
      $contactsByStudentCode = [];

      foreach ($sectionStudents as $student) {
        $studentCode = $student['user_id'];
        $existingUser = $existingUsers->get($studentCode);

        // Mode 1: Create only -> skip existing
        if ($this->mode === 'create' && $existingUser) {
          continue;
        }

        // Mode 2: Update existing -> skip non-existing
        if ($this->mode === 'update' && !$existingUser) {
          continue;
        }

        $rawPassword = $student['password'];

        $hashedPassword = ($student['status'] === AccountStatus::PRE_ACTIVATED->value && empty($rawPassword))
          ? $defaultPreActivatedHash
          : (!empty($rawPassword) ? Hash::make($rawPassword) : null);

        $userAttributes = [
          'username' => $student['username'],
          'first_name' => $student['first_name'],
          'middle_name' => $student['middle_name'],
          'last_name' => $student['last_name'],
          'extension_name' => $student['extension_name'],
          'birth_date' => $student['birth_date'],
          'gender' => $student['gender'],
          'home_address' => $student['home_address'],
          'present_address' => $student['present_address'],
          'contact_number' => $student['contact_number'],
          'email' => $student['email'],
          'status' => $student['status'],
        ];

        if ($hashedPassword !== null) {
          $userAttributes['password'] = $hashedPassword;
        }

        if ($existingUser) {
          // Update existing user
          $existingUser->update($userAttributes);

          StudentDetail::updateOrCreate(
            ['user_id' => $existingUser->id],
            [
              'year' => $student['year'],
              'program' => $student['program'],
              'major' => $student['major'],
              'section' => $section,
            ]
          );

          $ec = $student['emergency_contact'] ?? [];

          if ($this->hasCompleteEmergencyContact($ec)) {
            EmergencyContact::updateOrCreate(
              ['user_id' => $existingUser->id, 'is_primary' => true],
              [
                'name' => $ec['name'],
                'relationship' => $ec['relationship'],
                'contact_number' => $ec['contact_number'],
                'address' => $ec['address'],
              ]
            );
          }

          $totalProcessed++;
        } else {
          // Queue new user for batch insert
          $usersToInsert[] = [
            'profile_picture' => null,
            'user_id' => $studentCode,
            'role' => UserRole::STUDENT->value,
            'created_at' => $now,
            'updated_at' => $now,
            ...$userAttributes,
            'password' => $hashedPassword,
          ];

          $detailsByStudentCode[$studentCode] = [
            'year' => $student['year'],
            'program' => $student['program'],
            'major' => $student['major'],
            'section' => $section,
            'created_at' => $now,
            'updated_at' => $now,
          ];

          $ec = $student['emergency_contact'] ?? [];

          if ($this->hasCompleteEmergencyContact($ec)) {
            $contactsByStudentCode[$studentCode] = [
              'name' => $ec['name'],
              'relationship' => $ec['relationship'],
              'contact_number' => $ec['contact_number'],
              'address' => $ec['address'],
              'is_primary' => true,
              'created_at' => $now,
              'updated_at' => $now,
            ];
          }
        }
      }

      if (!empty($usersToInsert)) {
        User::insert($usersToInsert);

        $userPkMap = User::whereIn('user_id', array_keys($detailsByStudentCode))
          ->pluck('id', 'user_id');

        $studentDetailsBatch = [];
        $emergencyContactsBatch = [];

        foreach ($userPkMap as $studentCode => $userTableId) {
          $studentDetailsBatch[] = ['user_id' => $userTableId, ...$detailsByStudentCode[$studentCode]];

          if (isset($contactsByStudentCode[$studentCode])) {
            $emergencyContactsBatch[] = ['user_id' => $userTableId, ...$contactsByStudentCode[$studentCode]];
          }
        }

        if (!empty($studentDetailsBatch)) {
          StudentDetail::insert($studentDetailsBatch);
        }

        if (!empty($emergencyContactsBatch)) {
          EmergencyContact::insert($emergencyContactsBatch);
        }

        $totalProcessed += count($usersToInsert);
      }
    }

    return $totalProcessed;
  }

  private function normalizeRow(Collection $row): array {
    $ec = [
      'name' => $this->cleanCell($row, 'emergency_contact_name'),
      'relationship' => $this->cleanCell($row, 'emergency_contact_relationship'),
      'contact_number' => $this->cleanCell($row, 'emergency_contact_number'),
      'address' => $this->cleanCell($row, 'emergency_contact_address'),
    ];

    return [
      'role' => UserRole::STUDENT->value,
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
      'year' => $this->cleanCell($row, 'year'),
      'program' => $this->cleanCell($row, 'program'),
      'major' => $this->cleanCell($row, 'major'),
      'section' => $this->cleanCell($row, 'section'),
      'emergency_contact' => collect($ec)->filter()->isNotEmpty() ? $ec : null,
    ];
  }

  private function hasCompleteEmergencyContact(array $ec): bool {
    return !empty($ec['name'])
      && !empty($ec['relationship'])
      && !empty($ec['contact_number'])
      && !empty($ec['address']);
  }
}