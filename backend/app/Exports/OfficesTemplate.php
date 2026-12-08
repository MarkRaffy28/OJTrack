<?php

namespace App\Exports;

use App\Exports\Concerns\AppliesTemplateStyle;
use App\Exports\Concerns\HasTemplateValidations;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class OfficesTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  public function title(): string {
    return 'Offices';
  }

  public function headings(): array {
    return [
      'name',                      // A
      'address',                   // B
      'contact_email',             // C
      'contact_phone',             // D
      '',                          // E (spacer after office profile)
      'morning_in',                // F
      'morning_out',               // G
      'afternoon_in',              // H
      'afternoon_out',             // I
      'overtime_cutoff',           // J
      '',                          // K (spacer after schedule times)
      'allow_saturday_attendance', // L
      'allow_sunday_attendance',   // M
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

        // Create hidden Options sheet for boolean dropdowns
        $ranges = $this->createOptionsSheet($spreadsheet, [
          'boolean' => [
            'column' => 'A',
            'values' => ['true', 'false'],
          ],
        ]);

        // Default values when Column A (name) is filled
        $this->addDefaultWhenTriggerFilled($sheet, 'F', '07:30:00');
        $this->addDefaultWhenTriggerFilled($sheet, 'G', '12:00:00');
        $this->addDefaultWhenTriggerFilled($sheet, 'H', '13:00:00');
        $this->addDefaultWhenTriggerFilled($sheet, 'I', '17:00:00');
        $this->addDefaultWhenTriggerFilled($sheet, 'J', '17:30:00');
        $this->addDefaultWhenTriggerFilled($sheet, 'L', 'false');
        $this->addDefaultWhenTriggerFilled($sheet, 'M', 'false');

        // Dropdowns
        $this->addDropdown($sheet, 'L', $ranges['boolean']);
        $this->addDropdown($sheet, 'M', $ranges['boolean']);

        // Required & optional text fields
        $this->addRequiredText($sheet, 'A', 150);
        $this->addOptionalText($sheet, 'B', 255);
        $this->addOptionalEmail($sheet, 'C', 150);
        $this->addOptionalText($sheet, 'D', 20);

        // Time validations (HH:MM:SS or Excel time serial)
        foreach (['F', 'G', 'H', 'I', 'J'] as $column) {
          $this->addRequiredTime($sheet, $column);
        }

        // Format text & time columns (keep L & M as text so Excel doesn't coerce to uppercase TRUE/FALSE)
        $this->formatTextColumns($sheet, ['A', 'B', 'C', 'D', 'L', 'M']);
        $this->formatTimeColumns($sheet, ['F', 'G', 'H', 'I', 'J']);

        // Apply shared template styling, conditional highlights, and auto-sizing
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: ['A', 'F', 'G', 'H', 'I', 'J', 'L', 'M'],
          spacerColumns: ['E', 'K']
        );

        // Clamp formula-populated columns so formula strings don't inflate widths
        foreach (['F', 'G', 'H', 'I', 'J'] as $column) {
          $sheet->getColumnDimension($column)->setWidth(18);
        }

        $sheet->getColumnDimension('L')->setWidth(28);
        $sheet->getColumnDimension('M')->setWidth(28);
      },
    ];
  }
}