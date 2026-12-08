<?php

namespace App\Exports;

use App\Enums\AcademicMajor;
use App\Enums\AcademicProgram;
use App\Enums\AcademicYear;
use App\Enums\AccountStatus;
use App\Enums\UserGender;
use App\Exports\Concerns\AppliesTemplateStyle;
use App\Exports\Concerns\HasTemplateValidations;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class StudentsTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  public function title(): string {
    return 'Students';
  }

  public function headings(): array {
    return [
      'user_id',                        // A
      'status',                         // B
      'username',                       // C
      'password',                       // D
      '',                               // E (spacer after credentials/status)
      'first_name',                     // F
      'middle_name',                    // G
      'last_name',                      // H
      'extension_name',                 // I
      'birth_date',                     // J
      'gender',                         // K
      'home_address',                   // L
      'present_address',                // M
      'contact_number',                 // N
      'email',                          // O
      '',                               // P (spacer after email)
      'year',                           // Q
      'program',                        // R
      'major',                          // S
      'section',                        // T
      '',                               // U (spacer after section)
      'emergency_contact_name',         // V
      'emergency_contact_relationship', // W
      'emergency_contact_number',       // X
      'emergency_contact_address',      // Y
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

        // Create hidden Options sheet & map ranges
        $ranges = $this->createOptionsSheet($spreadsheet, [
          'status' => [
            'column' => 'A',
            'values' => array_map(fn(AccountStatus $s) => $s->value, AccountStatus::cases()),
          ],
          'gender' => [
            'column' => 'B',
            'values' => array_map(fn(UserGender $g) => $g->value, UserGender::cases()),
          ],
          'year' => [
            'column' => 'C',
            'values' => array_map(fn(AcademicYear $y) => $y->value, AcademicYear::cases()),
          ],
          'program' => [
            'column' => 'D',
            'values' => array_map(fn(AcademicProgram $p) => $p->value, AcademicProgram::cases()),
          ],
          'major' => [
            'column' => 'E',
            'values' => array_map(fn(AcademicMajor $m) => $m->value, AcademicMajor::cases()),
          ],
        ]);

        // Default status when Column A (user_id) is filled
        $this->addDefaultWhenTriggerFilled(
          $sheet,
          'B',
          AccountStatus::PRE_ACTIVATED->value
        );

        // Dropdowns pointing to hidden Options ranges
        $this->addDropdown($sheet, 'B', $ranges['status']);
        $this->addDropdown($sheet, 'K', $ranges['gender'], true);
        $this->addDropdown($sheet, 'Q', $ranges['year']);
        $this->addDropdown($sheet, 'R', $ranges['program']);
        $this->addDropdown($sheet, 'S', $ranges['major']);

        // Always required text fields
        $this->addRequiredText($sheet, 'A', 50);
        $this->addRequiredText($sheet, 'F', 100);
        $this->addRequiredText($sheet, 'H', 50);
        $this->addRequiredText($sheet, 'T', 10);

        // Optional text fields with maximum lengths
        $this->addOptionalText($sheet, 'G', 50);
        $this->addOptionalText($sheet, 'I', 10);

        // Status-dependent text fields
        $this->addConditionalText($sheet, 'C', 100); // username
        $this->addConditionalText($sheet, 'L', 255); // home_address
        $this->addConditionalText($sheet, 'M', 255); // present_address
        $this->addConditionalText($sheet, 'N', 15);  // contact_number
  
        $this->addConditionalText($sheet, 'V', 210); // emergency_contact_name
        $this->addConditionalText($sheet, 'W', 50);  // emergency_contact_relationship
        $this->addConditionalText($sheet, 'X', 15);  // emergency_contact_number
        $this->addConditionalText($sheet, 'Y', 255); // emergency_contact_address
  
        // Birth date & email
        $this->addConditionalDate($sheet, 'J');
        $this->addConditionalEmail($sheet, 'O', 100);

        // Number & date formats
        $this->formatTextColumns($sheet, ['A', 'C', 'D', 'N', 'O', 'X']);
        $this->formatDateColumns($sheet, ['J']);

        // Apply shared template styling, conditional highlights, and auto-sizing LAST
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: ['A', 'B', 'F', 'H', 'Q', 'R', 'S', 'T'],
          spacerColumns: ['E', 'P', 'U'],
          conditionalColumns: ['C', 'J', 'L', 'M', 'N', 'O', 'V', 'W', 'X', 'Y'],
          statusColumn: 'B',
          skipStatusValue: AccountStatus::PRE_ACTIVATED->value
        );
      },
    ];
  }
}