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
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;

class SupervisorsTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  protected function templateId(): string {
    return 'ojtrack.supervisors.v1';
  }

  public function title(): string {
    return 'Supervisors';
  }

  public function headings(): array {
    return [
      'user_id',         // A
      'status',          // B
      'username',        // C
      'password',        // D
      'first_name',      // E (spacer: thick left border)
      'middle_name',     // F
      'last_name',       // G
      'extension_name',  // H
      'birth_date',      // I
      'gender',          // J
      'home_address',    // K
      'present_address', // L
      'contact_number',  // M
      'email',           // N
      'office',          // O (spacer: thick left border)
      'position',        // P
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

        $userId = $this->col('user_id');
        $status = $this->col('status');
        $username = $this->col('username');
        $password = $this->col('password');
        $firstName = $this->col('first_name');
        $middleName = $this->col('middle_name');
        $lastName = $this->col('last_name');
        $extension = $this->col('extension_name');

        $birthDate = $this->col('birth_date');
        $gender = $this->col('gender');
        $homeAddress = $this->col('home_address');
        $presentAddress = $this->col('present_address');
        $contactNumber = $this->col('contact_number');
        $email = $this->col('email');

        $office = $this->col('office');
        $position = $this->col('position');

        // Create hidden Options sheet & map ranges
        $ranges = $this->createOptionsSheet($spreadsheet, [
          'status' => [
            'column' => Coordinate::stringFromColumnIndex(1),
            'values' => array_map(fn(AccountStatus $s) => $s->value, AccountStatus::cases()),
          ],
          'gender' => [
            'column' => Coordinate::stringFromColumnIndex(2),
            'values' => array_map(fn(UserGender $g) => $g->value, UserGender::cases()),
          ],
          'office' => [
            'column' => Coordinate::stringFromColumnIndex(3),
            'values' => Office::orderBy('name')->pluck('name')->all(),
          ],
        ]);

        // Default status when the user_id column is filled
        $this->addDefaultWhenTriggerFilled(
          $sheet,
          $status,
          AccountStatus::PRE_ACTIVATED->value
        );

        // Dropdowns pointing to hidden Options ranges
        $this->addDropdown($sheet, $status, $ranges['status']);
        $this->addDropdown($sheet, $gender, $ranges['gender'], allowBlank: true);
        $this->addDropdown($sheet, $office, $ranges['office']);

        // Always required text fields (user_id must also be unique in the sheet)
        $this->addUniqueRequiredText($sheet, $userId, 50);
        $this->addRequiredText($sheet, $firstName, 100);
        $this->addRequiredText($sheet, $lastName, 50);
        $this->addRequiredText($sheet, $position, 255);

        // Optional text fields with maximum lengths
        $this->addOptionalText($sheet, $middleName, 50);
        $this->addOptionalText($sheet, $extension, 10);

        // Status-dependent text fields
        $this->addConditionalText($sheet, $username, 100, $status);
        $this->addConditionalText($sheet, $homeAddress, 255, $status);
        $this->addConditionalText($sheet, $presentAddress, 255, $status);
        $this->addConditionalText($sheet, $contactNumber, 15, $status);

        // Birth date & email
        $this->addConditionalDate($sheet, $birthDate, $status);
        $this->addConditionalEmail($sheet, $email, 100, $status);

        // Number & date formats (text columns stop Excel from converting values like "001" or "1-2")
        $this->formatTextColumns($sheet, [
          $userId, $username, $password, $firstName, $middleName, $lastName, $extension,
          $homeAddress, $presentAddress, $contactNumber, $email, $office, $position,
        ]);
        $this->formatDateColumns($sheet, [$birthDate]);

        // Apply shared template styling, conditional highlights, and column widths LAST
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: [$userId, $status, $firstName, $lastName, $office, $position],
          spacerColumns: ['E', 'O'], // thick left border: before personal info, before office info
  
          conditionalColumns: [
            $username, $birthDate, $gender, $homeAddress, $presentAddress, $contactNumber, $email,
          ],

          statusColumn: $status,
          skipStatusValue: AccountStatus::PRE_ACTIVATED->value,
          columnWidths: [
            $userId => 16,
            $status => 20,
            $username => 22,
            $firstName => 22,
            $middleName => 22,
            $lastName => 22,
            $homeAddress => 45,
            $presentAddress => 45,
            $contactNumber => 18,
            $email => 35,
            $office => 30, // dropdown width also applies
            $position => 30,
          ],
          uniqueKeys: [[$userId]],
        );
      },
    ];
  }
}