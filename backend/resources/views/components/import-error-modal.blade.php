<div
  id="importErrorModal"
  class="fixed inset-0 z-50 flex items-center justify-center bg-text/50 p-4"
  role="dialog"
  aria-modal="true"
  onclick="if (event.target === this) this.remove()"
>
  <div class="w-full max-w-2xl overflow-hidden rounded-xl bg-surface shadow-xl">
    <div class="flex items-center justify-between gap-4 border-b border-border bg-danger-50 px-6 py-4">
      <div class="flex items-center gap-3">
        <span class="material-symbols-outlined material-symbols-md text-danger-600" aria-hidden="true">
          error
        </span>

        <div>
          <h3 class="text-base font-semibold text-danger-700">{{ $title }}</h3>

          <p class="text-sm text-danger-600">
            Fix the errors in the {{ count($errors) }} row(s) below and re-upload your file.
          </p>
        </div>
      </div>

      <button
        type="button"
        onclick="document.getElementById('importErrorModal').remove()"
        class="inline-flex text-danger-600 hover:text-danger-700"
        aria-label="Close"
      >
        <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
          close
        </span>
      </button>
    </div>

    <div class="max-h-96 divide-y divide-border-muted overflow-y-auto px-6 py-4">
      @foreach ($importErrors as $error)
        <div class="py-3 first:pt-0 last:pb-0">
          <div class="mb-1 flex items-center gap-2">
            <span class="inline-flex items-center rounded bg-danger-50 px-2.5 py-0.5 text-xs font-semibold text-danger-700">
              Row {{ $error['row'] }}
            </span>

            <span class="text-sm font-medium text-text">
              {{ $error['identifier'] ?? $error['user_id'] ?? 'N/A' }}

              @if (!empty($error['name']))
                — {{ $error['name'] }}
              @endif
            </span>
          </div>

          <ul class="list-disc space-y-0.5 pl-5 text-sm text-danger-600">
            @foreach ($error['messages'] as $message)
              <li>{{ $message }}</li>
            @endforeach
          </ul>
        </div>
      @endforeach
    </div>

    <div class="flex justify-end border-t border-border bg-background px-6 py-3">
      <button
        type="button"
        onclick="document.getElementById('importErrorModal').remove()"
        class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none"
      >
        Close
      </button>
    </div>
  </div>
</div>
