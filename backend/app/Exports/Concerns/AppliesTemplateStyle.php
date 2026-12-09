<?php

namespace App\Exports\Concerns;

use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\Document\Properties;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Conditional;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Protection;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

trait AppliesTemplateStyle {
  abstract protected function templateId(): string;

  protected function registerTemplateMetadata(Worksheet $sheet): void {
    $sheet->getParent()
      ->getProperties()
      ->setCustomProperty(
        'ojtrack_template_id',
        $this->templateId(),
        Properties::PROPERTY_TYPE_STRING
      );
  }


  private function firstColumn(): string {
    return Coordinate::stringFromColumnIndex(1);
  }

  /**
   * Resolve a column letter from its position in headings().
   */
  protected function col(string $heading): string {
    $index = array_search($heading, $this->headings(), true);

    if ($index === false) {
      throw new \InvalidArgumentException("Unknown heading: {$heading}");
    }

    return Coordinate::stringFromColumnIndex($index + 1);
  }

  /**
   * Apply standardized header, spacer, protection, conditional highlights,
   * and widest-row/dropdown auto-sizing across all templates.
   */
  protected function applyTemplateStyle(
    Worksheet $sheet,
    int $lastRow,
    array $requiredColumns = [],
    array $spacerColumns = [],
    array $conditionalColumns = [],
    ?string $statusColumn = null,
    string $skipStatusValue = 'pre_activated',
    array $columnWidths = [],
    array $uniqueKeys = []
  ): void {
    $this->registerTemplateMetadata($sheet);

    $highestColumn = $sheet->getHighestColumn();
    $highestColumnIndex = Coordinate::columnIndexFromString($highestColumn);
    $firstColumn = $this->firstColumn();
    $statusColumn ??= Coordinate::stringFromColumnIndex(2);

    // Base header styling (Slate dark theme)
    $sheet->getStyle("{$firstColumn}1:{$highestColumn}1")->applyFromArray([
      'font' => [
        'name' => 'Calibri',
        'size' => 11,
        'bold' => true,
        'color' => ['rgb' => 'F8FAFC'],
      ],
      'fill' => [
        'fillType' => Fill::FILL_SOLID,
        'startColor' => ['rgb' => '1E293B'],
      ],
      'alignment' => [
        'vertical' => Alignment::VERTICAL_CENTER,
        'horizontal' => Alignment::HORIZONTAL_CENTER,
        'wrapText' => true,
      ],
      'borders' => [
        'bottom' => [
          'borderStyle' => Border::BORDER_MEDIUM,
          'color' => ['rgb' => '0F172A'],
        ],
      ],
    ]);

    $sheet->getRowDimension(1)->setRowHeight(32);

    // Distinct accent fill for required columns
    foreach ($requiredColumns as $column) {
      $sheet->getStyle("{$column}1")->applyFromArray([
        'fill' => [
          'fillType' => Fill::FILL_SOLID,
          'startColor' => ['rgb' => '1D4ED8'],
        ],
      ]);
    }

    // Subtle grid borders on data cells & unlock editable cells
    $sheet->getStyle("{$firstColumn}2:{$highestColumn}{$lastRow}")->applyFromArray([
      'font' => [
        'name' => 'Calibri',
        'size' => 10,
      ],
      'alignment' => [
        'vertical' => Alignment::VERTICAL_CENTER,
      ],
      'borders' => [
        'allBorders' => [
          'borderStyle' => Border::BORDER_THIN,
          'color' => ['rgb' => 'E2E8F0'],
        ],
      ],
      'protection' => [
        'locked' => Protection::PROTECTION_UNPROTECTED,
      ],
    ]);

    // Keep header row locked so column names cannot be altered
    $sheet->getStyle("{$firstColumn}1:{$highestColumn}1")
      ->getProtection()
      ->setLocked(Protection::PROTECTION_PROTECTED);

    // Visual divider: thick left border on each declared spacer column (no empty column)
    foreach ($spacerColumns as $column) {
      $sheet->getStyle("{$column}1:{$column}{$lastRow}")->applyFromArray([
        'borders' => [
          'left' => [
            'borderStyle' => Border::BORDER_THICK,
            'color' => ['rgb' => '64748B'],
          ],
        ],
      ]);
    }

    // Conditional highlights. Order matters: the first rule wins on conflicts,
    // so duplicates (strong red) are added before missing-required (light red).
    foreach ($uniqueKeys as $keyColumns) {
      $this->addUniqueHighlight($sheet, (array) $keyColumns, $lastRow);
    }

    foreach ($requiredColumns as $column) {
      $this->addRequiredHighlight($sheet, $column, $lastRow, $highestColumn);
    }

    foreach ($conditionalColumns as $column) {
      $this->addConditionalHighlight(
        $sheet,
        $column,
        $lastRow,
        $highestColumn,
        $statusColumn,
        $skipStatusValue
      );
    }

    $this->applyColumnWidths($sheet, $highestColumnIndex, $columnWidths);
    $sheet->freezePane("{$firstColumn}2");

    // Enable worksheet protection while preserving user editing in unlocked cells
    $protection = $sheet->getProtection();
    $protection->setSheet(true);
    $protection->setSort(false);
    $protection->setFormatCells(false);
    $protection->setInsertRows(false);
    $protection->setDeleteRows(false);
  }

  private function applyColumnWidths(
    Worksheet $sheet,
    int $highestColumnIndex,
    array $columnWidths
  ): void {
    $dropdownWidths = $this->getDropdownMaxWidths($sheet);
    $defaultWidths = property_exists($this, 'defaultWidths') ? $this->defaultWidths : [];

    for ($colIndex = 1; $colIndex <= $highestColumnIndex; $colIndex++) {
      $colLetter = Coordinate::stringFromColumnIndex($colIndex);

      $header = (string) $sheet->getCell("{$colLetter}1")->getValue();

      $content = max(
        mb_strlen($header) * 1.15, // bold 11pt header
        $dropdownWidths[$colLetter] ?? 0,
        $defaultWidths[$colLetter] ?? 0
      );

      $width = min(max($content + 4, 12), 60);

      if (isset($columnWidths[$colLetter])) {
        $width = max($width, $columnWidths[$colLetter]);
      }

      $dimension = $sheet->getColumnDimension($colLetter);
      $dimension->setAutoSize(false);
      $dimension->setWidth(round($width, 1));
    }
  }

  protected function addRequiredHighlight(
    Worksheet $sheet,
    string $column,
    int $lastRow,
    ?string $highestColumn = null
  ): void {
    $highestColumn ??= $sheet->getHighestColumn();
    $firstColumn = $this->firstColumn();

    $this->applyRowHighlightFormula(
      $sheet,
      $column,
      $lastRow,
      "=AND(SUMPRODUCT(--(LEN(TRIM(\${$firstColumn}2:\${$highestColumn}2))>0))>0,LEN(TRIM({$column}2))=0)"
    );
  }

  protected function addConditionalHighlight(
    Worksheet $sheet,
    string $column,
    int $lastRow,
    ?string $highestColumn = null,
    ?string $statusColumn = null,
    string $skipStatusValue = 'pre_activated'
  ): void {
    $highestColumn ??= $sheet->getHighestColumn();
    $firstColumn = $this->firstColumn();
    $statusColumn ??= Coordinate::stringFromColumnIndex(2);

    $this->applyRowHighlightFormula(
      $sheet,
      $column,
      $lastRow,
      "=AND(SUMPRODUCT(--(LEN(TRIM(\${$firstColumn}2:\${$highestColumn}2))>0))>0,\${$statusColumn}2<>\"{$skipStatusValue}\",LEN(TRIM({$column}2))=0)"
    );
  }

  /**
   * Highlight rows whose key (one or more columns) appears more than once.
   * Works for pasted values, which data validation does not check.
   */
  protected function addUniqueHighlight(
    Worksheet $sheet,
    array $keyColumns,
    int $lastRow
  ): void {
    $first = $keyColumns[0];

    $matches = implode('*', array_map(
      fn(string $c) => "(\${$c}\$2:\${$c}\${$lastRow}=\${$c}2)",
      $keyColumns
    ));

    $formula = "=AND(LEN(TRIM(\${$first}2))>0,SUMPRODUCT(--{$matches})>1)";

    foreach ($keyColumns as $column) {
      $this->applyRowHighlightFormula($sheet, $column, $lastRow, $formula, 'FCA5A5');
    }
  }

  private function applyRowHighlightFormula(
    Worksheet $sheet,
    string $column,
    int $lastRow,
    string $formula,
    string $rgb = 'FEE2E2'
  ): void {
    $range = "{$column}2:{$column}{$lastRow}";

    $conditional = new Conditional();
    $conditional->setConditionType(Conditional::CONDITION_EXPRESSION);
    $conditional->addCondition($formula);

    $conditional->getStyle()->getFill()
      ->setFillType(Fill::FILL_SOLID)
      ->getStartColor()->setRGB($rgb);

    $existingStyles = $sheet->getConditionalStyles($range);
    $existingStyles[] = $conditional;

    $sheet->setConditionalStyles($range, $existingStyles);
  }

  private function getDropdownMaxWidths(Worksheet $sheet): array {
    $widths = [];

    foreach ($sheet->getDataValidationCollection() as $coordinate => $validation) {
      if ($validation->getType() !== DataValidation::TYPE_LIST) {
        continue;
      }

      if (!preg_match('/^([A-Z]+)\d+/', $coordinate, $matches)) {
        continue;
      }

      $colLetter = $matches[1];
      $formula = ltrim($validation->getFormula1(), '=');

      if (str_contains($formula, '!')) {
        [$refSheetName, $refRange] = explode('!', $formula, 2);
        $refSheet = $sheet->getParent()->getSheetByName(trim($refSheetName, "'"));
        $refRange = str_replace('$', '', $refRange);

        if ($refSheet) {
          foreach ($refSheet->rangeToArray($refRange, null, false, false, false) as $row) {
            $optionText = (string) ($row[0] ?? '');
            $widths[$colLetter] = max($widths[$colLetter] ?? 0, mb_strlen($optionText));
          }
        }
      }
    }

    return $widths;
  }
}