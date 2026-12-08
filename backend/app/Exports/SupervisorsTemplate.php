<?php

namespace App\Exports;

use App\Enums\AccountStatus;
use App\Enums\UserGender;
use App\Exports\Concerns\AppliesTemplateStyle;
use App\Exports\Concerns\HasTemplateValidations;
use App\Models\Office;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;

class SupervisorsTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  public function title(): string {
    return 'Supervisors';
  }

  public function headings(): array {
    return [
      'user_id',         // A
      'status',          // B
      'username',        // C
      'password',        // D
      '',                // E (spacer after credentials/status)
      'first_name',      // F
      'middle_name',     // G
      'last_name',       // H
      'extension_name',  // I
      'birth_date',      // J
      'gender',          // K
      'home_address',    // L
      'present_address', // M
      'contact_number',  // N
      'email',           // O
      '',                // P (spacer after email)
      'office',          // Q
      'position',        // R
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
          'office' => [
            'column' => 'C',
            'values' => Office::orderBy('name')->pluck('name')->all(),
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
        $this->addDropdown($sheet, 'Q', $ranges['office']);

        // Always required text fields (including office & position in pre_activated)
        $this->addRequiredText($sheet, 'A', 50);
        $this->addRequiredText($sheet, 'F', 100);
        $this->addRequiredText($sheet, 'H', 50);
        $this->addRequiredText($sheet, 'R', 255);

        // Optional text fields with maximum lengths
        $this->addOptionalText($sheet, 'G', 50);
        $this->addOptionalText($sheet, 'I', 10);

        // Status-dependent text fields
        $this->addConditionalText($sheet, 'C', 100); // username
        $this->addConditionalText($sheet, 'L', 255); // home_address
        $this->addConditionalText($sheet, 'M', 255); // present_address
        $this->addConditionalText($sheet, 'N', 15);  // contact_number
  
        // Birth date & email
        $this->addConditionalDate($sheet, 'J');
        $this->addConditionalEmail($sheet, 'O', 100);

        // Number & date formats
        $this->formatTextColumns($sheet, ['A', 'C', 'D', 'N', 'O', 'Q', 'R']);
        $this->formatDateColumns($sheet, ['J']);

        // Apply shared template styling, conditional highlights, and auto-sizing LAST
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: ['A', 'B', 'F', 'H', 'Q', 'R'],
          spacerColumns: ['E', 'P'],
          conditionalColumns: ['C', 'J', 'L', 'M', 'N', 'O'],
          statusColumn: 'B',
          skipStatusValue: AccountStatus::PRE_ACTIVATED->value
        );

        // Clamp formula-populated status column width
        $sheet->getColumnDimension('B')->setWidth(20);
      },
    ];
  }
}