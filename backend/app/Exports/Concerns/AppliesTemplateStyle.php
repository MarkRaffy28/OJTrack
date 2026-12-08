<?php

namespace App\Exports\Concerns;

use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Conditional;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Protection;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

trait AppliesTemplateStyle {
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
    string $statusColumn = 'D',
    string $skipStatusValue = 'pre_activated'
  ): void {
    $highestColumn = $sheet->getHighestColumn();
    $highestColumnIndex = Coordinate::columnIndexFromString($highestColumn);

    // Base header styling (Slate dark theme)
    $sheet->getStyle("A1:{$highestColumn}1")->applyFromArray([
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
    $sheet->getStyle("A2:{$highestColumn}{$lastRow}")->applyFromArray([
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
    $sheet->getStyle("A1:{$highestColumn}1")
      ->getProtection()
      ->setLocked(Protection::PROTECTION_PROTECTED);

    // Style and lock narrow spacer columns
    foreach ($spacerColumns as $column) {
      $sheet->getColumnDimension($column)->setAutoSize(false);
      $sheet->getColumnDimension($column)->setWidth(3);

      $sheet->getStyle("{$column}1:{$column}{$lastRow}")->applyFromArray([
        'fill' => [
          'fillType' => Fill::FILL_SOLID,
          'startColor' => ['rgb' => 'F1F5F9'],
        ],
        'borders' => [
          'top' => ['borderStyle' => Border::BORDER_NONE],
          'bottom' => ['borderStyle' => Border::BORDER_NONE],
          'left' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CBD5E1']],
          'right' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CBD5E1']],
        ],
        'protection' => [
          'locked' => Protection::PROTECTION_PROTECTED,
        ],
      ]);
    }

    // Dynamic row-aware conditional highlights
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

    // Auto-resize based on widest populated row OR widest dropdown option
    $dropdownMaxWidths = $this->getDropdownMaxWidths($sheet);

    for ($colIndex = 1; $colIndex <= $highestColumnIndex; $colIndex++) {
      $colLetter = Coordinate::stringFromColumnIndex($colIndex);
      if (in_array($colLetter, $spacerColumns, true)) {
        continue;
      }

      $sheet->getColumnDimension($colLetter)->setAutoSize(true);
    }

    $sheet->calculateColumnWidths();

    for ($colIndex = 1; $colIndex <= $highestColumnIndex; $colIndex++) {
      $colLetter = Coordinate::stringFromColumnIndex($colIndex);
      if (in_array($colLetter, $spacerColumns, true)) {
        continue;
      }

      $dimension = $sheet->getColumnDimension($colLetter);
      $widestCell = $dimension->getWidth();
      $widestOption = $dropdownMaxWidths[$colLetter] ?? 0;

      $dimension->setAutoSize(false);
      $dimension->setWidth(max($widestCell, $widestOption) + 4);
    }

    $sheet->freezePane('A2');

    // Enable worksheet protection while preserving user editing in unlocked cells
    $protection = $sheet->getProtection();
    $protection->setSheet(true);
    $protection->setSort(false);
    $protection->setFormatCells(false);
    $protection->setInsertRows(false);
    $protection->setDeleteRows(false);
  }

  protected function addRequiredHighlight(
    Worksheet $sheet,
    string $column,
    int $lastRow,
    ?string $highestColumn = null
  ): void {
    $highestColumn ??= $sheet->getHighestColumn();

    $this->applyRowHighlightFormula(
      $sheet,
      $column,
      $lastRow,
      "=AND(SUMPRODUCT(--(LEN(TRIM(\$A2:\${$highestColumn}2))>0))>0,LEN(TRIM({$column}2))=0)"
    );
  }

  protected function addConditionalHighlight(
    Worksheet $sheet,
    string $column,
    int $lastRow,
    ?string $highestColumn = null,
    string $statusColumn = 'B',
    string $skipStatusValue = 'pre_activated'
  ): void {
    $highestColumn ??= $sheet->getHighestColumn();

    $this->applyRowHighlightFormula(
      $sheet,
      $column,
      $lastRow,
      "=AND(SUMPRODUCT(--(LEN(TRIM(\$A2:\${$highestColumn}2))>0))>0,\${$statusColumn}2<>\"{$skipStatusValue}\",LEN(TRIM({$column}2))=0)"
    );
  }

  private function applyRowHighlightFormula(
    Worksheet $sheet,
    string $column,
    int $lastRow,
    string $formula
  ): void {
    $range = "{$column}2:{$column}{$lastRow}";

    $conditional = new Conditional();
    $conditional->setConditionType(Conditional::CONDITION_EXPRESSION);
    $conditional->addCondition($formula);

    $conditional->getStyle()->getFill()
      ->setFillType(Fill::FILL_SOLID)
      ->getStartColor()->setRGB('FEE2E2');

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