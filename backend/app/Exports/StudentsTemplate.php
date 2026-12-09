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
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;

class StudentsTemplate implements
  FromArray,
  WithHeadings,
  WithEvents,
  WithTitle {
  use AppliesTemplateStyle;
  use HasTemplateValidations;

  protected function templateId(): string {
    return 'ojtrack.students.v1';
  }

  public function title(): string {
    return 'Students';
  }

  public function headings(): array {
    return [
      'user_id',                        // A
      'status',                         // B
      'username',                       // C
      'password',                       // D
      'first_name',                     // E (spacer: thick left border)
      'middle_name',                    // F
      'last_name',                      // G
      'extension_name',                 // H
      'birth_date',                     // I
      'gender',                         // J
      'home_address',                   // K
      'present_address',                // L
      'contact_number',                 // M
      'email',                          // N
      'year',                           // O (spacer: thick left border)
      'program',                        // P
      'major',                          // Q
      'section',                        // R
      'emergency_contact_name',         // S (spacer: thick left border)
      'emergency_contact_relationship', // T
      'emergency_contact_number',       // U
      'emergency_contact_address',      // V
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

        $year = $this->col('year');
        $program = $this->col('program');
        $major = $this->col('major');

        $section = $this->col('section');
        $emergencyName = $this->col('emergency_contact_name');
        $emergencyRelationship = $this->col('emergency_contact_relationship');
        $emergencyNumber = $this->col('emergency_contact_number');
        $emergencyAddress = $this->col('emergency_contact_address');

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
          'year' => [
            'column' => Coordinate::stringFromColumnIndex(3),
            'values' => array_map(fn(AcademicYear $y) => $y->value, AcademicYear::cases()),
          ],
          'program' => [
            'column' => Coordinate::stringFromColumnIndex(4),
            'values' => array_map(fn(AcademicProgram $p) => $p->value, AcademicProgram::cases()),
          ],
          'major' => [
            'column' => Coordinate::stringFromColumnIndex(5),
            'values' => array_map(fn(AcademicMajor $m) => $m->value, AcademicMajor::cases()),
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
        $this->addDropdown($sheet, $year, $ranges['year']);
        $this->addDropdown($sheet, $program, $ranges['program']);
        $this->addDropdown($sheet, $major, $ranges['major']);

        // Always required text fields (user_id must also be unique in the sheet)
        $this->addUniqueRequiredText($sheet, $userId, 50);
        $this->addRequiredText($sheet, $firstName, 100);
        $this->addRequiredText($sheet, $lastName, 50);
        $this->addRequiredText($sheet, $section, 10);

        // Optional text fields with maximum lengths
        $this->addOptionalText($sheet, $middleName, 50);
        $this->addOptionalText($sheet, $extension, 10);

        // Status-dependent text fields
        $this->addConditionalText($sheet, $username, 100, $status);
        $this->addConditionalText($sheet, $homeAddress, 255, $status);
        $this->addConditionalText($sheet, $presentAddress, 255, $status);
        $this->addConditionalText($sheet, $contactNumber, 15, $status);
        $this->addConditionalText($sheet, $emergencyName, 210, $status);
        $this->addConditionalText($sheet, $emergencyRelationship, 50, $status);
        $this->addConditionalText($sheet, $emergencyNumber, 15, $status);
        $this->addConditionalText($sheet, $emergencyAddress, 255, $status);

        // Birth date & email
        $this->addConditionalDate($sheet, $birthDate, $status);
        $this->addConditionalEmail($sheet, $email, 100, $status);

        // Number & date formats (text columns stop Excel from converting values like "001" or "1-2")
        $this->formatTextColumns($sheet, [
          $userId, $username, $password, $firstName, $middleName, $lastName, $extension,
          $homeAddress, $presentAddress, $contactNumber, $email, $section,
          $emergencyName, $emergencyRelationship, $emergencyNumber, $emergencyAddress,
        ]);
        $this->formatDateColumns($sheet, [$birthDate]);

        // Apply shared template styling, conditional highlights, and column widths LAST
        $this->applyTemplateStyle(
          sheet: $sheet,
          lastRow: $this->rowLimit,
          requiredColumns: [
            $userId, $status, $firstName, $lastName, $year, $program, $major, $section,
          ],

          spacerColumns: ['E', 'O', 'S'], // thick left border: before personal info, academic info, emergency contact
          conditionalColumns: [
            $username, $birthDate, $gender, $homeAddress, $presentAddress, $contactNumber, $email,
            $emergencyName, $emergencyRelationship, $emergencyNumber, $emergencyAddress,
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
            $emergencyName => 32,
            $emergencyNumber => 26,
            $emergencyAddress => 45,
          ],
          uniqueKeys: [[$userId]],
        );
      },
    ];
  }
}