<?php

namespace App\Exports\Concerns;

use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Protection;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

trait HasTemplateValidations {
  protected int $rowLimit = 1000;

  protected array $defaultWidths = [];

  protected function createOptionsSheet(Spreadsheet $spreadsheet, array $definitions): array {
    $optionsSheet = $spreadsheet->createSheet();
    $optionsSheet->setTitle('Options');
    $optionsSheet->setSheetState(Worksheet::SHEETSTATE_HIDDEN);

    $ranges = [];

    foreach ($definitions as $key => $config) {
      $ranges[$key] = $this->populateOptionsColumn(
        $optionsSheet,
        $config['column'],
        $config['values']
      );
    }

    $spreadsheet->setActiveSheetIndex(0);

    return $ranges;
  }

  protected function addDefaultWhenTriggerFilled(
    Worksheet $sheet,
    string $targetColumn,
    string|int|float $defaultValue,
    ?string $triggerColumn = null
  ): void {
    $triggerColumn ??= Coordinate::stringFromColumnIndex(1);

    $formattedDefault = \is_string($defaultValue)
      ? '"' . str_replace('"', '""', $defaultValue) . '"'
      : $defaultValue;

    $this->defaultWidths[$targetColumn] = max(
      $this->defaultWidths[$targetColumn] ?? 0,
      mb_strlen((string) $defaultValue)
    );

    for ($row = 2; $row <= $this->rowLimit; $row++) {
      $sheet->setCellValue(
        "{$targetColumn}{$row}",
        "=IF(LEN(TRIM(\${$triggerColumn}{$row}))>0,{$formattedDefault},\"\")"
      );
    }
  }

  protected function populateOptionsColumn(
    Worksheet $optionsSheet,
    string $column,
    array $options
  ): string {
    $values = array_values($options);

    foreach ($values as $index => $value) {
      $row = $index + 1;
      $optionsSheet->setCellValue("{$column}{$row}", $value);
    }

    $lastOptionRow = max(count($values), 1);

    return "=Options!\${$column}\$1:\${$column}\${$lastOptionRow}";
  }

  protected function addDropdown(
    Worksheet $sheet,
    string $column,
    string $rangeFormula,
    bool $allowBlank = false
  ): void {
    $validation = new DataValidation();

    $validation->setType(DataValidation::TYPE_LIST);
    $validation->setErrorStyle(DataValidation::STYLE_STOP);
    $validation->setAllowBlank($allowBlank);
    $validation->setShowInputMessage(true);
    $validation->setShowErrorMessage(true);
    $validation->setShowDropDown(true);
    $validation->setErrorTitle('Invalid selection');
    $validation->setError('Please select a valid option.');
    $validation->setFormula1($rangeFormula);

    $sheet->setDataValidation(
      "{$column}2:{$column}{$this->rowLimit}",
      $validation
    );
  }

  protected function addRequiredText(
    Worksheet $sheet,
    string $column,
    int $maxLength
  ): void {
    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(LEN(TRIM({$column}2))>0,LEN({$column}2)<={$maxLength})",
      "This field is required and cannot exceed {$maxLength} characters."
    );
  }

  protected function addUniqueRequiredText(
    Worksheet $sheet,
    string $column,
    int $maxLength
  ): void {
    $range = "\${$column}\$2:\${$column}\${$this->rowLimit}";

    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(LEN(TRIM({$column}2))>0,LEN({$column}2)<={$maxLength},SUMPRODUCT(--({$range}={$column}2))=1)",
      "This field is required, must be unique in this sheet, and cannot exceed {$maxLength} characters."
    );
  }

  protected function addOptionalText(
    Worksheet $sheet,
    string $column,
    int $maxLength
  ): void {
    $this->addCustomValidation(
      $sheet,
      $column,
      "=LEN({$column}2)<={$maxLength}",
      "Maximum length is {$maxLength} characters."
    );
  }

  protected function addConditionalText(
    Worksheet $sheet,
    string $column,
    int $maxLength,
    ?string $statusColumn = null
  ): void {
    $statusColumn ??= Coordinate::stringFromColumnIndex(2);

    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(LEN({$column}2)<={$maxLength},OR(\${$statusColumn}2=\"pre_activated\",LEN(TRIM({$column}2))>0))",
      "Required for active or suspended accounts. Maximum {$maxLength} characters."
    );
  }

  protected function addConditionalDate(
    Worksheet $sheet,
    string $column,
    ?string $statusColumn = null
  ): void {
    $statusColumn ??= Coordinate::stringFromColumnIndex(2);

    $this->addCustomValidation(
      $sheet,
      $column,
      "=OR(AND(\${$statusColumn}2=\"pre_activated\",{$column}2=\"\"),AND(ISNUMBER({$column}2),{$column}2>=DATE(1900,1,1),{$column}2<=TODAY()))",
      "Enter a valid birth date that is not in the future. Required for active or suspended accounts."
    );
  }

  protected function addConditionalEmail(
    Worksheet $sheet,
    string $column,
    int $maxLength,
    ?string $statusColumn = null
  ): void {
    $statusColumn ??= Coordinate::stringFromColumnIndex(2);

    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(LEN({$column}2)<={$maxLength},IF({$column}2=\"\",TRUE,IFERROR(AND(SEARCH(\"@\",{$column}2)>1,SEARCH(\".\",{$column}2,SEARCH(\"@\",{$column}2)+2)>0),FALSE)),OR(\${$statusColumn}2=\"pre_activated\",LEN(TRIM({$column}2))>0))",
      "Enter a valid email address. Required for active or suspended accounts."
    );
  }

  protected function addOptionalEmail(
    Worksheet $sheet,
    string $column,
    int $maxLength
  ): void {
    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(LEN({$column}2)<={$maxLength},IF({$column}2=\"\",TRUE,IFERROR(AND(SEARCH(\"@\",{$column}2)>1,SEARCH(\".\",{$column}2,SEARCH(\"@\",{$column}2)+2)>0),FALSE)))",
      "Enter a valid email address (maximum {$maxLength} characters)."
    );
  }

  protected function addRequiredTime(
    Worksheet $sheet,
    string $column
  ): void {
    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(LEN(TRIM({$column}2))>0,OR(AND(ISNUMBER({$column}2),{$column}2>=0,{$column}2<1),ISNUMBER(TIMEVALUE({$column}2))))",
      "Enter a valid time in HH:MM:SS format (e.g., 08:00:00)."
    );
  }

  protected function addRequiredInteger(
    Worksheet $sheet,
    string $column,
    int $min,
    int $max
  ): void {
    $this->addCustomValidation(
      $sheet,
      $column,
      "=AND(ISNUMBER({$column}2),{$column}2=INT({$column}2),{$column}2>={$min},{$column}2<={$max})",
      "Enter a whole number from {$min} to {$max}."
    );
  }

  protected function addCustomValidation(
    Worksheet $sheet,
    string $column,
    string $formula,
    string $error
  ): void {
    $validation = new DataValidation();

    $validation->setType(DataValidation::TYPE_CUSTOM);
    $validation->setErrorStyle(DataValidation::STYLE_STOP);
    $validation->setAllowBlank(true);
    $validation->setShowInputMessage(true);
    $validation->setShowErrorMessage(true);
    $validation->setErrorTitle('Invalid input');
    $validation->setError($error);
    $validation->setFormula1($formula);

    $sheet->setDataValidation(
      "{$column}2:{$column}{$this->rowLimit}",
      $validation
    );
  }

  protected function fillLockedColumn(
    Worksheet $sheet,
    string $column,
    array $values
  ): void {
    $values = array_values($values);

    foreach ($values as $index => $value) {
      $sheet->setCellValueExplicit(
        $column . ($index + 2),
        $value,
        DataType::TYPE_STRING
      );
    }

    // Unlock every data cell, then lock only the filled cells of this column
    $lastColumn = $sheet->getHighestColumn();

    $sheet->getStyle("A2:{$lastColumn}{$this->rowLimit}")
      ->getProtection()
      ->setLocked(Protection::PROTECTION_UNPROTECTED);

    if ($values !== []) {
      $lastRow = \count($values) + 1;

      $sheet->getStyle("{$column}2:{$column}{$lastRow}")
        ->getProtection()
        ->setLocked(Protection::PROTECTION_PROTECTED);
    }

    $sheet->getProtection()->setSheet(true);
  }

  protected function formatTextColumns(Worksheet $sheet, array $columns): void {
    foreach ($columns as $column) {
      $sheet->getStyle("{$column}2:{$column}{$this->rowLimit}")
        ->getNumberFormat()
        ->setFormatCode('@');
    }
  }

  protected function formatDateColumns(Worksheet $sheet, array $columns, string $format = 'yyyy-mm-dd'): void {
    foreach ($columns as $column) {
      $sheet->getStyle("{$column}2:{$column}{$this->rowLimit}")
        ->getNumberFormat()
        ->setFormatCode($format);
    }
  }

  protected function formatTimeColumns(
    Worksheet $sheet,
    array $columns,
    string $format = 'hh:mm:ss'
  ): void {
    foreach ($columns as $column) {
      $sheet->getStyle("{$column}2:{$column}{$this->rowLimit}")
        ->getNumberFormat()
        ->setFormatCode($format);
    }
  }
}
