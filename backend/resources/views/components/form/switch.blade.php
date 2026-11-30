@props([
    "id",
    "name",
    "label" => null,
    "icon" => null,
    "value" => false,
    "onLabel" => "Enabled",
    "offLabel" => "Disabled",
    "required" => false,
    "disabled" => false,
    "readonly" => false,
  ])

@php
  $dotName = str_replace(["[", "]"], [".", ""], $name);
  $dotName = rtrim($dotName, ".");
  $hasError = $errors->has($dotName);
  $inputValue = $errors->any() ? old($dotName, $value) : $value ?? false;
  $isChecked = filter_var($inputValue, FILTER_VALIDATE_BOOLEAN);
  $isLocked = $readonly || $disabled;
@endphp

<div>
  @if ($label)
    <label
      @class ([
        "mb-2 block text-xs font-bold uppercase tracking-wider",
        "text-danger-500" => $hasError,
        "text-text-muted" => !$hasError
      ])
      for="{{ $id }}"
    >
      {{ $label }}
      <span
        data-required-marker
        @class (["text-danger-500", "hidden" => !$required])
      >
        *
      </span>
    </label>
  @endif

  {{-- Unchecked checkboxes submit nothing, so send 0 as the fallback --}}
  @if (!$disabled)
    <input
      type="hidden"
      name="{{ $name }}"
      value="{{ $readonly && $isChecked ? 1 : 0 }}"
    />
  @endif

  <label
    for="{{ $id }}"
    @class ([
      "flex items-center gap-2 px-3 py-2 text-base text-text transition-colors duration-200",
      "rounded-md border-2 bg-background has-[:focus-visible]:border-primary-500" => !$readonly,
      "border-danger-500" => $hasError && !$readonly,
      "border-border" => !$hasError && !$readonly,
      "bg-background text-text-muted" => $readonly,
      "cursor-pointer" => !$isLocked,
      "cursor-not-allowed" => $isLocked
    ])
  >
    @if ($icon)
      <span class="material-symbols-outlined material-symbols-md text-text-subtle" aria-hidden="true">
        {{ $icon }}
      </span>
    @endif

    <span class="flex-1">
      <span class="hidden peer-checked:inline"></span>
      <span data-switch-text>
        {{ $isChecked ? $onLabel : $offLabel }}
      </span>
    </span>

    <span
      class="relative inline-flex items-center"
      @class (["opacity-60" => $isLocked])
    >
      <input
        id="{{ $id }}"
        type="checkbox"
        class="peer sr-only"
        @if (!$readonly) name="{{ $name }}" @endif
        value="1"
        @checked ($isChecked)
        @required ($required)
        @disabled ($isLocked)
        {{ $attributes->merge(["data-on-label" => $onLabel, "data-off-label" => $offLabel]) }}
        onchange="this.closest('label').querySelector('[data-switch-text]').textContent = this.checked ? this.dataset.onLabel : this.dataset.offLabel"
      />

      <span class="bg-border peer-checked:bg-primary-600 peer-focus-visible:ring-primary-500 after:bg-surface block h-6 w-11 rounded-full transition-colors duration-200 peer-focus-visible:ring-2 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:transition-transform after:duration-200 peer-checked:after:translate-x-5"></span>
    </span>
  </label>

  @error ($dotName)
    <p class="text-danger-500 mt-1 text-sm">{{ $message }}</p>
  @enderror
</div>
