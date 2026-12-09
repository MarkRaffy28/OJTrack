<?php

namespace App\Exports;

use App\Enums\OjtStatus;
use App\Enums\SettingKey;
use App\Exports\Concerns\AppliesTemplateStyle;
use App\Exports\Concerns\HasTemplateValidations;
use App\Models\Office;
use App\Models\Ojt;
use App\Models\Setting;
use App\Models\User;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class AssignmentsTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  protected function templateId(): string {
    return 'ojtrack.assignments.v1';
  }

  public function title(): string {
    return 'Assignments';
  }

  public function headings(): array {
    return [
      'student',        // A
      'office',         // B
      'instructor',     // C
      'ojt_period',     // D (spacer: thick left border)
      'required_hours', // E
      'status',         // F
    ];
  }

  public function array(): array {
    return [];
  }

  public function registerEvents(): array {
    return [
      AfterSheet::class => function (AfterSheet $event) {
        $sheet = $event->sheet->getDelegate();
        $spreadsheet = $sheet->getParent();

        $student = $this->col('student');
        $office = $this->col('office');
        $instructor = $this->col('instructor');
        $period = $this->col('ojt_period');
        $hours = $this->col('required_hours');
        $status = $this->col('status');

        $latestOjt = Ojt::query()->orderByDesc('start_date')->orderByDesc('id')->first();

        $latestPeriod = $latestOjt
          ? "{$latestOjt->academic_year} / {$latestOjt->term->value}"
          : '';

        $requiredHours = Setting::query()
          ->where('setting_key', SettingKey::REQUIRED_HOURS->value)
          ->value('setting_value');

        // Create hidden Options sheet & map ranges
        $ranges = $this->createOptionsSheet($spreadsheet, [
          'student' => [
            'column' => Coordinate::stringFromColumnIndex(1),
            'values' => User::query()
              ->where('role', 'student')
              ->orderBy('last_name')
              ->get()
              ->map(fn($user) => "{$user->user_id} - {$user->full_name}")
              ->all(),
          ],

          'office' => [
            'column' => Coordinate::stringFromColumnIndex(2),
            'values' => Office::orderBy('name')->pluck('name')->all(),
          ],

          'instructor' => [
            'column' => Coordinate::stringFromColumnIndex(3),
            'values' => User::query()
              ->where('role', 'instructor')
              ->orderBy('last_name')
              ->get()
              ->map(fn($user) => "{$user->user_id} - {$user->full_name}")
              ->all(),
          ],

          'ojt_period' => [
            'column' => Coordinate::stringFromColumnIndex(4),
            'values' => Ojt::query()
              ->orderByDesc('start_date')
              ->orderByDesc('id')
              ->get()
              ->map(fn($ojt) => "{$ojt->academic_year} / {$ojt->term->value}")
              ->all(),
          ],

          'status' => [
            'column' => Coordinate::stringFromColumnIndex(5),
            'values' => array_map(fn(OjtStatus $status) => $status->value, OjtStatus::cases()),
          ],
        ]);

        // Default values when the student column is filled
        $this->addDefaultWhenTriggerFilled($sheet, $period, $latestPeriod);
        $this->addDefaultWhenTriggerFilled($sheet, $hours, is_numeric($requiredHours) ? (float) $requiredHours : '');
        $this->addDefaultWhenTriggerFilled($sheet, $status, OjtStatus::ONGOING->value);

        // Required text fields
        $this->addRequiredText($sheet, $student, 255);
        $this->addRequiredText($sheet, $office, 150);
        $this->addRequiredText($sheet, $instructor, 255);
        $this->addRequiredText($sheet, $period, 100);

        $this->addCustomValidation(
          $sheet,
          $hours,
          "=AND(ISNUMBER({$hours}2),{$hours}2>0,{$hours}2<=999.99)",
          'Enter required hours greater than zero.'
        );

        // Apply dropdowns after text validations so they remain available in Excel.
        // A column holds one validation, so the student + period uniqueness is
        // enforced by highlight (uniqueKeys) instead of validation.
        foreach ([
          $student => 'student',
          $office => 'office',
          $instructor => 'instructor',
          $period => 'ojt_period',
        ] as $column => $key) {
          $this->addDropdown($sheet, $column, $ranges[$key]);
        }

        $this->addDropdown($sheet, $status, $ranges['status']);

        // Number formats
        $this->formatTextColumns($sheet, [$student, $office, $instructor, $period, $status]);

        $sheet->getStyle("{$hours}2:{$hours}{$this->rowLimit}")
          ->getAlignment()
          ->setHorizontal(Alignment::HORIZONTAL_LEFT);

        // Apply shared template styling, conditional highlights, and column widths LAST.
        // Student and instructor widths come from the longest "user_id - full name" option.
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: [$student, $office, $instructor, $period, $hours, $status],
          spacerColumns: ['D'], // thick left border, between instructor and period
          columnWidths: [
            $student => 32,
            $office => 30,
            $instructor => 32,
            $period => 22,
            $hours => 18,
            $status => 16,
          ],
          uniqueKeys: [[$student, $period]],
        );
      },
    ];
  }
}