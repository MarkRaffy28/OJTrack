@php
  $studentOjt ??= null;
  $isEdit = $studentOjt !== null;

  $route = "{$currentRole}.assignments." . ($isEdit ? "update" : "store");
  $action = $isEdit ? route($route, $studentOjt) : route($route);
  $method = $isEdit ? "PUT" : "POST";

  $studentOptions = $students->pluck("full_name", "id")->toArray();

  $instructorOptions = $instructors
    ->mapWithKeys(
      fn($instructor) => [
        $instructor->id =>
          $instructor->full_name .
          ($instructor->instructorDetail?->section
            ? " ({$instructor->instructorDetail->program->name}-{$instructor->instructorDetail->section})"
            : ""),
      ],
    )
    ->toArray();

  $officeOptions = $offices->pluck("name", "id")->toArray();

  $ojtOptions = $ojts
    ->mapWithKeys(fn($ojt) => [$ojt->id => $ojt->academic_year . " / " . $ojt->term->value])
    ->toArray();

  $studentValue = $isEdit ? $studentOjt->student_id : null;
  $instructorValue = $isEdit ? $studentOjt->instructor_id : null;
  $officeValue = $isEdit ? $studentOjt->office_id : request()->query("office_id");
  $ojtValue = $isEdit ? $studentOjt->ojt_id : null;
  $requiredHoursValue = $isEdit ? $studentOjt->required_hours : $settings["required_hours"] ?? "";
  $statusValue = $isEdit ? $studentOjt->status->value : null;
@endphp

@extends ("layouts.app")

@section ("title", $isEdit ? "Edit Assignment" : "Create Assignment")
@section ("header_title", $isEdit ? "Edit Assignment" : "Create Assignment")

@section ("header_description",
  $isEdit
    ? "Update the details of the selected student assignment below."
    : "Create a new student OJT assignment and assign the office and OJT period.")

@section ("header_go_back", "")

@section ("content")
  <div class="mx-auto w-full max-w-6xl">
    <x-form.form method="{{ $method }}" action="{{ $action }}">
      <div class="space-y-6">
        {{-- HERO HEADER (EDIT ONLY) --}}
        @if ($isEdit)
          <div class="border-border bg-surface rounded-2xl border p-6 shadow-sm">
            <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div class="bg-primary-50 text-primary-600 flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
                <span class="material-symbols-outlined material-symbols-md" aria-hidden="true">
                  assignment
                </span>
              </div>

              <div class="min-w-0 flex-1">
                <h2 class="text-text truncate text-lg font-semibold">
                  {{ $studentOjt->student->full_name }}
                </h2>

                <p class="text-text-muted truncate text-sm">
                  {{ $studentOjt->office->name ?? "Unassigned Office" }}
                </p>
              </div>
            </div>
          </div>
        @endif

        {{-- TWO-COLUMN LAYOUT --}}
        <div
          class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
          data-fluid-grid
          data-gap="24"
          data-max-cols="2"
        >
          {{-- PEOPLE & PLACEMENT --}}
          <section class="border-border bg-surface overflow-hidden rounded-2xl border shadow-sm">
            <div class="border-border-muted bg-background flex items-center gap-2 border-b px-5 py-3">
              <span class="material-symbols-outlined material-symbols-md text-primary-600" aria-hidden="true">
                group
              </span>

              <h2 class="text-text text-sm font-semibold">
                People & Placement
              </h2>
            </div>

            <div class="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:grid-cols-2">
              <div class="min-w-0 sm:col-span-2">
                <x-fields.assignment
                  field="student_id"
                  :value="$studentValue"
                  :options="$studentOptions"
                />
              </div>

              <div class="min-w-0 sm:col-span-2">
                <x-fields.assignment
                  field="instructor_id"
                  :value="$instructorValue"
                  :options="$instructorOptions"
                />
              </div>

              <div class="min-w-0 sm:col-span-2">
                <x-fields.assignment
                  field="office_id"
                  :value="$officeValue"
                  :options="$officeOptions"
                />
              </div>
            </div>
          </section>

          {{-- PROGRAM & REQUIREMENTS --}}
          <section class="border-border bg-surface overflow-hidden rounded-2xl border shadow-sm">
            <div class="border-border-muted bg-background flex items-center gap-2 border-b px-5 py-3">
              <span class="material-symbols-outlined material-symbols-md text-primary-600" aria-hidden="true">
                tune
              </span>

              <h2 class="text-text text-sm font-semibold">
                Program & Requirements
              </h2>
            </div>

            <div class="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:grid-cols-2">
              <div class="min-w-0 sm:col-span-2">
                <x-fields.assignment
                  field="ojt_id"
                  :value="$ojtValue"
                  :options="$ojtOptions"
                />
              </div>

              <div class="min-w-0">
                <x-fields.assignment
                  field="required_hours"
                  :value="$requiredHoursValue"
                />
              </div>

              <div class="min-w-0">
                <x-fields.assignment field="status" :value="$statusValue" />
              </div>
            </div>
          </section>
        </div>

        {{-- ACTIONS --}}
        <div class="border-border bg-surface flex items-center justify-end gap-3 rounded-2xl border p-4 shadow-sm">
          <a
            href="{{ route("{$currentRole}.assignments.index") }}"
            class="border-border bg-surface text-text hover:bg-background inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors"
          >
            Cancel
          </a>

          <x-form.submit />
        </div>
      </div>
    </x-form.form>
  </div>
@endsection
