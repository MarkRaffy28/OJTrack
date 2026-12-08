<?php

namespace App\View\Components;

use Closure;
use Illuminate\Contracts\View\View;

class ImportErrorModal extends BaseComponent {
  public function __construct(
    public array $importErrors = [],
    public string $title = 'Import Failed — No Records Were Inserted',
  ) {
  }

  public function render(): View|Closure|string {
    return view('components.import-error-modal');
  }
}