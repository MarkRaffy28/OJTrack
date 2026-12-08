<?php

namespace App\View\Components\Fields;

use App\Enums\FieldMode;
use App\Enums\Fields\AppVersionField;
use App\Models\AppVersion as AppVersionModel;

class AppVersion extends BaseField {
  public function __construct(
    string|AppVersionField $field,
    string|FieldMode $mode = FieldMode::EDIT,
    public ?AppVersionModel $appVersion = null,
    public ?bool $required = null,
    public ?bool $disabled = null,
  ) {
    $this->fieldEnum = $this->parseEnum($field, AppVersionField::class);
    $this->mode = $this->parseMode($mode);
  }

  public function config(): ?array {
    return match ($this->fieldEnum) {
      AppVersionField::LATEST_VERSION => [
        'id' => AppVersionField::LATEST_VERSION->value,
        'name' => AppVersionField::LATEST_VERSION->value,
        'label' => 'Latest Version',
        'icon' => 'tag',
        'type' => 'text',
        'required' => true,
      ],
      AppVersionField::LATEST_BUILD => [
        'id' => AppVersionField::LATEST_BUILD->value,
        'name' => AppVersionField::LATEST_BUILD->value,
        'label' => 'Latest Build',
        'icon' => 'numbers',
        'type' => 'number',
        'required' => true,
      ],
      AppVersionField::MINIMUM_VERSION => [
        'id' => AppVersionField::MINIMUM_VERSION->value,
        'name' => AppVersionField::MINIMUM_VERSION->value,
        'label' => 'Minimum Version',
        'icon' => 'tag',
        'type' => 'text',
        'required' => true,
      ],
      AppVersionField::MINIMUM_BUILD => [
        'id' => AppVersionField::MINIMUM_BUILD->value,
        'name' => AppVersionField::MINIMUM_BUILD->value,
        'label' => 'Minimum Build',
        'icon' => 'numbers',
        'type' => 'number',
        'required' => true,
      ],
      AppVersionField::WEB_URL => [
        'id' => AppVersionField::WEB_URL->value,
        'name' => AppVersionField::WEB_URL->value,
        'label' => 'Web URL',
        'icon' => 'link',
        'type' => 'url',
        'required' => true,
      ],
      AppVersionField::DOWNLOAD_URL => [
        'id' => AppVersionField::DOWNLOAD_URL->value,
        'name' => AppVersionField::DOWNLOAD_URL->value,
        'label' => 'Download URL',
        'icon' => 'download',
        'type' => 'url',
        'required' => false,
      ],
      AppVersionField::RELEASE_NOTES => [
        'id' => AppVersionField::RELEASE_NOTES->value,
        'name' => AppVersionField::RELEASE_NOTES->value,
        'label' => 'Release Notes',
        'icon' => 'notes',
        'type' => 'textarea',
        'required' => false,
      ],
      AppVersionField::IS_ACTIVE => [
        'id' => AppVersionField::IS_ACTIVE->value,
        'name' => AppVersionField::IS_ACTIVE->value,
        'label' => 'Active Release',
        'icon' => 'check_circle',
        'type' => 'switch',
        'required' => false,
      ],
      default => null,
    };
  }

  protected function resolveValue(): mixed {
    return $this->appVersion?->{$this->fieldEnum->value};
  }
}
