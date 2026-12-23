<?php

namespace App\Exports;

use App\Exports\Concerns\AppliesTemplateStyle;
use App\Exports\Concerns\HasTemplateValidations;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;
use App\Constants\AttendanceConstants;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;

class OfficesTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  protected function templateId(): string {
    return 'ojtrack.offices.v2';
  }

  public function title(): string {
    return 'Offices';
  }

  public function headings(): array {
    return [
      'name',                      // A
      'address',                   // B
      'contact_email',             // C
      'contact_phone',             // D
      'morning_in',                // E (spacer: thick left border)
      'morning_out',               // F
      'afternoon_in',              // G
      'afternoon_out',             // H
      'overtime_cutoff',           // I
      'overtime_minutes',          // J
      'allow_saturday_attendance', // K (spacer: thick left border)
      'allow_sunday_attendance',   // L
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

        $name = $this->col('name');
        $address = $this->col('address');
        $email = $this->col('contact_email');
        $phone = $this->col('contact_phone');
        $morningIn = $this->col('morning_in');
        $morningOut = $this->col('morning_out');
        $afternoonIn = $this->col('afternoon_in');
        $afternoonOut = $this->col('afternoon_out');
        $overtimeCutoff = $this->col('overtime_cutoff');
        $overtimeMinutes = $this->col('overtime_minutes');
        $saturday = $this->col('allow_saturday_attendance');
        $sunday = $this->col('allow_sunday_attendance');

        $timeColumns = [$morningIn, $morningOut, $afternoonIn, $afternoonOut, $overtimeCutoff];

        // Create hidden Options sheet for boolean dropdowns
        $ranges = $this->createOptionsSheet($spreadsheet, [
          'boolean' => [
            'column' => Coordinate::stringFromColumnIndex(1),
            'values' => ['true', 'false'],
          ],
        ]);

        // Default values when the name column is filled
        $this->addDefaultWhenTriggerFilled($sheet, $morningIn, AttendanceConstants::DEFAULT_MORNING_IN_TIME);
        $this->addDefaultWhenTriggerFilled($sheet, $morningOut, AttendanceConstants::DEFAULT_MORNING_OUT_TIME);
        $this->addDefaultWhenTriggerFilled($sheet, $afternoonIn, AttendanceConstants::DEFAULT_AFTERNOON_IN_TIME);
        $this->addDefaultWhenTriggerFilled($sheet, $afternoonOut, AttendanceConstants::DEFAULT_AFTERNOON_OUT_TIME);
        $this->addDefaultWhenTriggerFilled($sheet, $overtimeCutoff, AttendanceConstants::DEFAULT_OVERTIME_CUTOFF_TIME);
        $this->addDefaultWhenTriggerFilled($sheet, $overtimeMinutes, '15');
        $this->addDefaultWhenTriggerFilled($sheet, $saturday, 'false');
        $this->addDefaultWhenTriggerFilled($sheet, $sunday, 'false');

        // Dropdowns
        $this->addDropdown($sheet, $saturday, $ranges['boolean']);
        $this->addDropdown($sheet, $sunday, $ranges['boolean']);

        // Required & optional text fields (name must also be unique in the sheet)
        $this->addUniqueRequiredText($sheet, $name, 150);
        $this->addOptionalText($sheet, $address, 255);
        $this->addOptionalEmail($sheet, $email, 150);
        $this->addOptionalText($sheet, $phone, 20);
        $this->addRequiredInteger($sheet, $overtimeMinutes, 0, 1440);

        // Time validations (HH:MM:SS or Excel time serial)
        foreach ($timeColumns as $column) {
          $this->addRequiredTime($sheet, $column);
        }

        // Format text & time columns (keep boolean columns as text so Excel doesn't coerce to uppercase TRUE/FALSE)
        $this->formatTextColumns($sheet, [$name, $address, $email, $phone, $saturday, $sunday]);
        $this->formatTimeColumns($sheet, $timeColumns);

        // Apply shared template styling, conditional highlights, and column widths LAST
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: [$name, ...$timeColumns, $overtimeMinutes, $saturday, $sunday],
          spacerColumns: ['E', 'K'], // thick left border: before schedule times, before weekend flags
          columnWidths: [
            $name => 40,
            $address => 45,
            $email => 32,
            $phone => 18,
            $overtimeMinutes => 18,
          ],
          uniqueKeys: [[$name]],
        );
      },
    ];
  }
}
