<?php

namespace App\Exports;

use App\Enums\OjtStatus;
use App\Exports\Concerns\AppliesTemplateStyle;
use App\Exports\Concerns\HasTemplateValidations;
use App\Models\Office;
use App\Models\Ojt;
use App\Models\Setting;
use App\Models\User;
use App\Enums\SettingKey;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class AssignmentsTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  public function title(): string {
    return 'Assignments';
  }

  public function headings(): array {
    return [
      'student',        // A
      'office',         // B
      'instructor',     // C
      '',               // D (spacer after instructor)
      'ojt_period',     // E
      'required_hours', // F
      'status',         // G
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
        $latestOjt = Ojt::query()->orderByDesc('start_date')->orderByDesc('id')->first();

        $latestPeriod = $latestOjt
          ? "{$latestOjt->academic_year} / {$latestOjt->term->value}"
          : '';

        $requiredHours = Setting::query()->where('setting_key', SettingKey::REQUIRED_HOURS->value)->value('setting_value');

        $ranges = $this->createOptionsSheet($spreadsheet, [
          'student' => [
            'column' => 'A',
            'values' => User::query()->where('role', 'student')
              ->orderBy('last_name')
              ->get()
              ->map(fn($user) => "{$user->user_id} - {$user->full_name}")->all()
          ],
          'office' => [
            'column' => 'B',
            'values' => Office::orderBy('name')
              ->pluck('name')
              ->all()
          ],
          'instructor' => [
            'column' => 'C',
            'values' => User::query()
              ->where('role', 'instructor')
              ->orderBy('last_name')
              ->get()
              ->map(fn($user) => "{$user->user_id} - {$user->full_name}")->all()
          ],
          'ojt_period' => [
            'column' => 'D',
            'values' => Ojt::query()
              ->orderByDesc('start_date')
              ->orderByDesc('id')
              ->get()
              ->map(fn($ojt) => "{$ojt->academic_year} / {$ojt->term->value}")->all()
          ],
          'status' => [
            'column' => 'E',
            'values' => array_map(fn(OjtStatus $status) => $status->value, OjtStatus::cases())
          ],
        ]);

        $this->addDefaultWhenTriggerFilled($sheet, 'E', $latestPeriod);
        $this->addDefaultWhenTriggerFilled($sheet, 'F', is_numeric($requiredHours) ? (float) $requiredHours : '');
        $this->addDefaultWhenTriggerFilled($sheet, 'G', OjtStatus::ONGOING->value);

        $this->addRequiredText($sheet, 'A', 255);
        $this->addRequiredText($sheet, 'B', 150);
        $this->addRequiredText($sheet, 'C', 255);
        $this->addRequiredText($sheet, 'E', 100);
        $this->addCustomValidation($sheet, 'F', '=AND(ISNUMBER(F2),F2>0,F2<=999.99)', 'Enter required hours greater than zero.');

        // Apply dropdowns after text validations so they remain available in Excel.
        foreach (['A' => 'student', 'B' => 'office', 'C' => 'instructor', 'E' => 'ojt_period'] as $column => $key) {
          $this->addDropdown($sheet, $column, $ranges[$key]);
        }

        $this->addDropdown($sheet, 'G', $ranges['status']);
        $this->formatTextColumns($sheet, ['A', 'B', 'C', 'E', 'G']);

        $sheet->getStyle("F2:F{$this->rowLimit}")
          ->getAlignment()
          ->setHorizontal(Alignment::HORIZONTAL_LEFT);

        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: ['A', 'B', 'C', 'E', 'F', 'G'],
          spacerColumns: ['D'],
        );
      },
    ];
  }
}
