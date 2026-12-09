<?php

namespace App\Imports;

use App\Enums\OjtStatus;
use App\Enums\SettingKey;
use App\Imports\Concerns\HandlesSheetImport;
use App\Models\Office;
use App\Models\Ojt;
use App\Models\Setting;
use App\Models\StudentOjt;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithCalculatedFormulas;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class AssignmentsImport implements
  SkipsEmptyRows,
  ToCollection,
  WithCalculatedFormulas,
  WithEvents,
  WithHeadingRow,
  WithMultipleSheets {
  use HandlesSheetImport;

  private array $students = [];
  private array $offices = [];
  private array $instructors = [];
  private array $ojts = [];
  private ?Ojt $latestOjt = null;
  private string $defaultRequiredHours;

  public function __construct(
    public string $mode = 'create',
    public bool $dryRun = false
  ) {
  }

  protected function expectedTemplateId(): string {
    return 'ojtrack.assignments.v1';
  }

  public function sheets(): array {
    return ['Assignments' => $this];
  }

  public function collection(Collection $rows): void {
    $this->loadLookups();

    $this->processSheetRows(
      rows: $rows,
      mapRow: fn(Collection $row) => $this->normalizeRow($row),
      rules: fn(array $data) => $this->buildRules($data),
      persist: fn(Collection $validPayloads) => $this->persistAssignments($validPayloads),
      uniqueFields: [['student_id', 'ojt_id']],
      identifierField: 'student',
      dryRun: $this->dryRun,

      shouldSkip: fn(array $data) => $this->mode === 'create' && StudentOjt::withTrashed()
        ->where('student_id', $data['student_id'] ?? 0)
        ->where('ojt_id', $data['ojt_id'] ?? 0)
        ->exists(),
    );
  }

  private function loadLookups(): void {
    $this->students = User::with('studentDetail')
      ->where('role', 'student')
      ->get()
      ->flatMap(fn($user) => [
        $this->key($user->user_id) => $user,
        $this->key($user->full_name) => $user,
        $this->key("{$user->user_id} - {$user->full_name}") => $user,
      ])->all();

    $this->offices = Office::pluck('id', 'name')
      ->mapWithKeys(fn($id, $name) => [$this->key($name) => $id])->all();

    $this->instructors = User::with('instructorDetail')
      ->where('role', 'instructor')
      ->get()
      ->flatMap(fn($user) => [
        $this->key($user->user_id) => $user,
        $this->key($user->full_name) => $user,
        $this->key("{$user->user_id} - {$user->full_name}") => $user,
      ])->all();

    $ojts = Ojt::query()
      ->orderByDesc('start_date')
      ->orderByDesc('id')
      ->get();

    $this->latestOjt = $ojts->first();

    $this->ojts = $ojts->flatMap(fn($ojt) => [
      $this->key("{$ojt->academic_year} / {$ojt->term->value}") => $ojt->id,
      $this->key("{$ojt->academic_year} - {$ojt->term->value}") => $ojt->id,
    ])->all();

    $this->defaultRequiredHours = (string) Setting::query()
      ->where('setting_key', SettingKey::REQUIRED_HOURS->value)
      ->value('setting_value');
  }

  private function normalizeRow(Collection $row): array {
    $student = $this->students[$this->key($this->cleanCell($row, 'student'))] ?? null;
    $officeName = $this->cleanCell($row, 'office');
    $office = $this->offices[$this->key($officeName)] ?? null;
    $instructor = $this->instructors[$this->key($this->cleanCell($row, 'instructor'))] ?? null;
    $period = $this->cleanCell($row, 'ojt_period');

    return [
      'student' => $this->cleanCell($row, 'student'),
      'student_id' => $student?->id,
      'office' => $officeName,
      'office_id' => $office,
      'instructor' => $this->cleanCell($row, 'instructor'),
      'instructor_id' => $instructor?->id,

      'ojt_period' => $period ?: ($this->latestOjt
        ? "{$this->latestOjt->academic_year} / {$this->latestOjt->term->value}"
        : null
      ),

      'ojt_id' => $period === null
        ? $this->latestOjt?->id
        : ($this->ojts[$this->key($period)] ?? null),

      'required_hours' => $this->cleanCell($row, 'required_hours') ?: $this->defaultRequiredHours,
      'status' => $this->cleanCell($row, 'status') ?: OjtStatus::ONGOING->value,
    ];
  }

  private function buildRules(array $data): array {
    return [
      'student_id' => [
        'required',
        'integer',
        Rule::exists('users', 'id')->where('role', 'student')
      ],

      'office_id' => ['required', 'integer', 'exists:offices,id'],

      'instructor_id' => [
        'required',
        'integer',
        Rule::exists('users', 'id')->where('role', 'instructor'),

        function (string $attribute, mixed $value, \Closure $fail) use ($data): void {
          $student = $this->students[$this->key($data['student'] ?? '')] ?? null;
          $instructor = $this->instructors[$this->key($data['instructor'] ?? '')] ?? null;

          if (!$student || !$instructor) {
            return;
          }

          $studentProgram = $student->studentDetail?->program;
          $studentSection = $student->studentDetail?->section;
          $instructorProgram = $instructor->instructorDetail?->program;
          $instructorSection = $instructor->instructorDetail?->section;

          if ($studentProgram !== $instructorProgram || $studentSection !== $instructorSection) {
            $fail("The instructor's program and section must match the student's program and section.");
          }
        },
      ],
      'ojt_id' => ['required', 'integer', 'exists:ojts,id'],
      'required_hours' => ['required', 'numeric', 'min:0.01', 'max:999.99'],
      'status' => ['required', Rule::enum(OjtStatus::class)],
    ];
  }

  private function persistAssignments(Collection $payloads): int {
    $count = 0;

    foreach ($payloads as $data) {
      $assignment = StudentOjt::withTrashed()
        ->firstOrNew(['student_id' => $data['student_id'], 'ojt_id' => $data['ojt_id']]);

      if ($this->mode === 'update' && !$assignment->exists) {
        continue;
      }

      if ($this->mode === 'create' && $assignment->exists) {
        continue;
      }

      $isNew = !$assignment->exists;

      $assignment->fill([
        'office_id' => $data['office_id'],
        'instructor_id' => $data['instructor_id'],
        'required_hours' => $data['required_hours'],
        'status' => $data['status'],
      ])->save();

      if ($assignment->trashed()) {
        $assignment->restore();
      }

      if ($isNew) {
        $this->createdCount++;
      } else {
        $this->updatedCount++;
      }

      $count++;
    }

    return $count;
  }

  private function key(?string $value): string {
    return mb_strtolower(trim((string) $value));
  }
}
