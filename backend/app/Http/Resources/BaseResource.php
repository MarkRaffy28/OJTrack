<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

abstract class BaseResource extends JsonResource {
  protected string $variant = 'default';

  public static function withVariant(mixed $resource, string $variant): static {
    return (new static($resource))->setVariant($variant);
  }

  protected function setVariant(string $variant): static {
    $this->variant = $variant;

    return $this;
  }

  public function toArray(Request $request): array {
    if ($this->variant === 'default') {
      return $this->default($request);
    }

    if (!method_exists($this, $this->variant)) {
      throw new \InvalidArgumentException(
        "Unknown resource variant: {$this->variant}"
      );
    }

    return $this->{$this->variant}($request);
  }

  protected function default(Request $request): array {
    return parent::toArray($request);
  }
}