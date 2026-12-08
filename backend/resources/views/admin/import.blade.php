@extends('layouts.app')

@section('title', $config['title'])
@section('header_title', $config['title'])
@section('header_description', $config['description'])

@section('content')
  <div class="space-y-4">
    @if (!empty($config['instructions']))
      <div class="flex gap-3 rounded-xl border border-info-500 bg-info-50 p-4">
        <span class="material-symbols-outlined material-symbols-md text-info-600" aria-hidden="true">
          info
        </span>

        <ul class="space-y-1 text-sm text-text">
          @foreach ($config['instructions'] as $instruction)
            <li>{{ $instruction }}</li>
          @endforeach
        </ul>
      </div>
    @endif

    <div class="divide-y divide-border-muted rounded-xl border border-border bg-surface">
      <div class="flex items-center justify-between gap-4 p-5">
        <div class="flex items-center gap-3">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
            <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
              table_view
            </span>
          </span>

          <div>
            <h2 class="text-sm font-semibold text-text">
              Download the template
            </h2>

            <p class="text-sm text-text-muted">
              Keep the column headers unchanged.
            </p>
          </div>
        </div>

        <a
          href="{{ route('admin.imports.template', $type) }}"
          class="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text hover:bg-background focus:ring-2 focus:ring-primary-500 focus:outline-none"
        >
          <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
            download
          </span>
          Template
        </a>
      </div>

      <form
        method="POST"
        action="{{ route('admin.imports.store', $type) }}"
        enctype="multipart/form-data"
        class="space-y-4 p-5"
      >
        @csrf

        <div class="flex items-center gap-3">
          <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
            <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
              upload_file
            </span>
          </span>

          <div>
            <h2 class="text-sm font-semibold text-text">
              Upload the completed file
            </h2>

            <p class="text-sm text-text-muted">
              .xlsx, .xls or .csv, up to 10 MB.
            </p>
          </div>
        </div>

        <div class="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-background px-4 py-6 text-center">
          <span class="material-symbols-outlined material-symbols-md text-text-subtle" aria-hidden="true">
            cloud_upload
          </span>

          <input
            type="file"
            name="file"
            accept=".xlsx,.xls,.csv"
            required
            class="block text-sm text-text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-700 hover:file:bg-primary-100"
          >
        </div>

        @error('file')
          <p class="flex items-center gap-2 text-sm text-danger-700">
            <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
              error
            </span>
            {{ $message }}
          </p>
        @enderror

        {{-- Add this section inside the <form>, before the submit button --}}
        <div class="space-y-3 pt-2">
          <div>
            <h3 class="text-sm font-semibold text-text">
              Choose how existing {{ Str::singular($type) }} records should be handled.
            </h3>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            @php
              $modes = [
                'create' => [
                  'title' => 'Create only',
                  'description' => "Skip existing {$type}. Recommended for routine imports.",
                ],
                'update' => [
                  'title' => 'Update existing',
                  'description' => "Update matching {$type} without creating new records.",
                ],
                'upsert' => [
                  'title' => 'Create and update',
                  'description' => "Create new {$type} and update matching existing {$type}.",
                ],
              ];
            @endphp

            @foreach ($modes as $value => $option)
              <label class="relative flex cursor-pointer rounded-lg border border-border bg-background p-4 hover:bg-surface has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50/40 has-[:checked]:ring-1 has-[:checked]:ring-primary-600">
                <input
                  type="radio"
                  name="mode"
                  value="{{ $value }}"
                  class="mt-0.5 size-4 shrink-0 border-border text-primary-600 focus:ring-primary-500"
                  @checked(old('mode', 'create') === $value)
                >
                <span class="ml-3 flex flex-col">
                  <span class="text-sm font-medium text-text">
                    {{ $option['title'] }}
                  </span>

                  <span class="mt-1 text-xs text-text-muted">
                    {{ $option['description'] }}
                  </span>
                </span>
              </label>
            @endforeach
          </div>

          @error('mode')
            <p class="flex items-center gap-2 text-sm text-danger-700">
              <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
                error
              </span>
              {{ $message }}
            </p>
          @enderror
        </div>

        <div class="flex justify-end">
          <button
            type="submit"
            class="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none"
          >
            <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
              upload
            </span>
            Import
          </button>
        </div>
      </form>
    </div>
  </div>
@endsection
