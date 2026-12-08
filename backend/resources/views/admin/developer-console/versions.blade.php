@extends ("layouts.developer-console")

@section ("title", "Versions")

@php
  $storeRoute = route($currentRole . ".developer-console.versions.store");

  $updateRouteTemplate = route($currentRole . ".developer-console.versions.update", [
    "appVersion" => "__ID__",
  ]);

  $editingId = old("editing_id");
  $lastVersion = $versions->first() ?? $activeVersion;
  $defaultWebUrl = $lastVersion?->web_url ?? config("app_version.web_url");
  $defaultDownloadUrl = $lastVersion?->download_url ?? config("app_version.download_url");
@endphp

@section ("content")
  <div class="space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h1 class="text-text text-lg font-semibold">App versions</h1>

        <p class="text-text-muted text-sm">
          Controls the update prompt shown to mobile users.
        </p>
      </div>

      <button
        type="button"
        data-version-create
        class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-500 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white transition focus:ring-2 focus:outline-none"
      >
        <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
          add
        </span>
        New version
      </button>
    </div>

    {{-- Active release --}}
    <section class="border-border bg-surface rounded-lg border p-4">
      <h2 class="text-text-muted mb-3 flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
        <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
          check_circle
        </span>
        Active release
      </h2>

      @if ($activeVersion)
        <dl class="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt class="text-text-subtle text-xs">Latest</dt>

            <dd class="text-text font-mono">
              {{ $activeVersion->latest_version }}

              <span class="text-text-muted">
                ({{ $activeVersion->latest_build }})
              </span>
            </dd>
          </div>

          <div>
            <dt class="text-text-subtle text-xs">Minimum</dt>

            <dd class="text-text font-mono">
              {{ $activeVersion->minimum_version }}

              <span class="text-text-muted">
                ({{ $activeVersion->minimum_build }})
              </span>
            </dd>
          </div>

          <div>
            <dt class="text-text-subtle text-xs">Updated</dt>

            <dd class="text-text">
              {{ $activeVersion->updated_at?->diffForHumans() }}
            </dd>
          </div>
        </dl>
      @else
        <p class="border-warning-500/40 bg-warning-50 text-warning-700 rounded-md border px-3 py-2 text-sm">
          No active release. Clients will not receive update information.
        </p>
      @endif
    </section>

    {{-- Versions table --}}
    <section class="border-border bg-surface overflow-hidden rounded-lg border">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-border bg-background text-text-muted border-b text-xs uppercase">
            <tr>
              <th class="px-4 py-3 font-semibold">Latest</th>
              <th class="px-4 py-3 font-semibold">Minimum</th>
              <th class="px-4 py-3 font-semibold">Status</th>
              <th class="px-4 py-3 font-semibold">Created</th>
              <th class="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody class="divide-border-muted divide-y">
            @forelse ($versions as $version)
              <tr class="hover:bg-background/60 transition">
                <td class="px-4 py-3 align-top">
                  <div class="text-text font-mono">
                    {{ $version->latest_version }}

                    <span class="text-text-muted">
                      ({{ $version->latest_build }})
                    </span>
                  </div>
                  @if ($version->release_notes)
                    <p class="text-text-subtle mt-1 line-clamp-1 max-w-xs text-xs">
                      {{ $version->release_notes }}
                    </p>
                  @endif
                </td>

                <td class="text-text-muted px-4 py-3 align-top font-mono">
                  {{ $version->minimum_version }} ({{ $version->minimum_build }})
                </td>

                <td class="px-4 py-3 align-top">
                  @if ($version->is_active)
                    <span class="bg-success-50 text-success-700 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium">
                      <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
                        check_circle
                      </span>
                      Active
                    </span>
                  @else
                    <span class="text-text-subtle text-xs">Inactive</span>
                  @endif
                </td>

                <td class="text-text-muted px-4 py-3 align-top whitespace-nowrap">
                  {{ $version->created_at?->format("M d, Y") }}
                </td>

                <td class="px-4 py-3 align-top">
                  <div class="flex items-center justify-end gap-1">
                    <a
                      href="{{ $version->web_url }}"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open web URL"
                      class="text-text-muted hover:text-text rounded-md p-1.5 transition"
                    >
                      <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
                        link
                      </span>
                    </a>

                    @if ($version->download_url)
                      <a
                        href="{{ $version->download_url }}"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open download URL"
                        class="text-text-muted hover:text-text rounded-md p-1.5 transition"
                      >
                        <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
                          download
                        </span>
                      </a>
                    @endif

                    <button
                      type="button"
                      data-version-edit
                      data-version="{{ json_encode([
                        "id" => $version->id,
                        "latest_version" => $version->latest_version,
                        "latest_build" => $version->latest_build,
                        "minimum_version" => $version->minimum_version,
                        "minimum_build" => $version->minimum_build,
                        "web_url" => $version->web_url,
                        "download_url" => $version->download_url,
                        "release_notes" => $version->release_notes,
                        "is_active" => $version->is_active,
                      ]) }}"
                      aria-label="Edit version {{ $version->latest_version }}"
                      class="text-text-muted hover:text-primary-400 rounded-md p-1.5 transition"
                    >
                      <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
                        edit
                      </span>
                    </button>

                    <form
                      method="POST"
                      action="{{ route($currentRole . ".developer-console.versions.destroy", $version) }}"
                      data-confirm="Delete version {{ $version->latest_version }} (Build {{ $version->latest_build }})?"
                    >
                      @csrf
                      @method ("DELETE")
                      <button
                        type="submit"
                        @disabled ($version->is_active)
                        aria-label="Delete version {{ $version->latest_version }}"
                        title="{{ $version->is_active ? "Active release cannot be deleted" : "Delete" }}"
                        class="text-text-muted hover:text-danger-500 rounded-md p-1.5 transition disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-text-muted"
                      >
                        <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            @empty
              <tr>
                <td colspan="5" class="px-4 py-10">
                  <div class="text-text-muted flex items-center justify-center gap-2">
                    <span class="material-symbols-outlined material-symbols-md text-text-subtle" aria-hidden="true">
                      new_releases
                    </span>

                    <span>No versions yet. Add the first release.</span>
                  </div>
                </td>
              </tr>
            @endforelse
          </tbody>
        </table>
      </div>
    </section>
  </div>

  {{-- Create / edit dialog (single form, so field ids stay unique) --}}
  <dialog
    id="version-dialog"
    class="border-border bg-surface text-text m-auto w-full max-w-2xl rounded-lg border p-0 backdrop:bg-black/60"
  >
    <form
      id="version-form"
      method="POST"
      action="{{ $editingId ? str_replace("__ID__", $editingId, $updateRouteTemplate) : $storeRoute }}"
      data-store-url="{{ $storeRoute }}"
      data-update-url="{{ $updateRouteTemplate }}"
    >
      @csrf
      <input
        type="hidden"
        name="_method"
        id="version-method"
        value="{{ $editingId ? "PUT" : "POST" }}"
      />

      <input
        type="hidden"
        name="editing_id"
        id="version-editing-id"
        value="{{ $editingId }}"
      />

      <div class="border-border flex items-center justify-between border-b px-5 py-4">
        <h2 id="version-dialog-title" class="text-text text-base font-semibold">
          {{ $editingId ? "Edit version" : "New version" }}
        </h2>

        <button
          type="button"
          data-version-close
          aria-label="Close"
          class="text-text-muted hover:text-text rounded-md p-1 transition"
        >
          <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <div class="grid max-h-[70vh] gap-4 overflow-y-auto px-5 py-4 sm:grid-cols-2">
        <x-fields.app-version field="latest_version" />
        <x-fields.app-version field="latest_build" />
        <x-fields.app-version field="minimum_version" />
        <x-fields.app-version field="minimum_build" />

        <div class="sm:col-span-2">
          <x-fields.app-version field="web_url" />
        </div>

        <div class="sm:col-span-2">
          <x-fields.app-version field="download_url" />
        </div>

        <div class="sm:col-span-2">
          <x-fields.app-version field="release_notes" />
        </div>

        <div class="sm:col-span-2">
          <x-fields.app-version field="is_active" />
        </div>
      </div>

      <div class="border-border flex items-center justify-end gap-2 border-t px-5 py-4">
        <button
          type="button"
          data-version-close
          class="border-border text-text-muted hover:text-text rounded-md border px-3 py-2 text-sm transition"
        >
          Cancel
        </button>

        <button
          type="submit"
          class="bg-primary-600 hover:bg-primary-700 focus:ring-primary-500 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white transition focus:ring-2 focus:outline-none"
        >
          <span class="material-symbols-outlined material-symbols-xs" aria-hidden="true">
            save
          </span>
          Save
        </button>
      </div>
    </form>
  </dialog>

  <script>
    (() => {
      const dialog = document.getElementById("version-dialog");
      const form = document.getElementById("version-form");
      const method = document.getElementById("version-method");
      const editingId = document.getElementById("version-editing-id");
      const title = document.getElementById("version-dialog-title");

      const fields = [
        "latest_version",
        "latest_build",
        "minimum_version",
        "minimum_build",
        "web_url",
        "download_url",
        "release_notes",
        "is_active",
      ];

      const setField = (name, value) => {
        form.querySelectorAll(`[name="${name}"]`).forEach((el) => {
          if (el.type === "hidden") return;

          if (el.type === "checkbox") {
            el.checked = Boolean(value);
          } else {
            el.value = value ?? "";
          }

          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        });
      };

      const defaultValues = {
        latest_version: @json($lastVersion?->latest_version ?? ""),
        latest_build: @json($lastVersion?->latest_build ?? ""),
        minimum_version: @json($lastVersion?->minimum_version ?? ""),
        minimum_build: @json($lastVersion?->minimum_build ?? ""),
        web_url: @json($defaultWebUrl),
        download_url: @json($defaultDownloadUrl),
        release_notes: @json($lastVersion?->release_notes ?? ""),
        is_active: true,
      };

      const openCreate = () => {
        fields.forEach((name) => setField(name, defaultValues[name] ?? ""));
        form.action = form.dataset.storeUrl;
        method.value = "POST";
        editingId.value = "";
        title.textContent = "New version";
        dialog.showModal();
      };

      const openEdit = (data) => {
        fields.forEach((name) => setField(name, data[name]));
        form.action = form.dataset.updateUrl.replace("__ID__", data.id);
        method.value = "PUT";
        editingId.value = data.id;
        title.textContent = "Edit version";
        dialog.showModal();
      };

      document
        .querySelector("[data-version-create]")
        .addEventListener("click", openCreate);

      document.querySelectorAll("[data-version-edit]").forEach((button) => {
        button.addEventListener("click", () =>
          openEdit(JSON.parse(button.dataset.version)),
        );
      });

      document.querySelectorAll("[data-version-close]").forEach((button) => {
        button.addEventListener("click", () => dialog.close());
      });

      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });

      document.querySelectorAll("form[data-confirm]").forEach((el) => {
        el.addEventListener("submit", (event) => {
          if (!window.confirm(el.dataset.confirm)) event.preventDefault();
        });
      });

      // Reopen with old input after a validation failure.
      @if ($errors->any() && old("latest_version") !== null)
        dialog.showModal();
      @endif
    })();
  </script>
@endsection
