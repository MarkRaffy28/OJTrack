@extends ("layouts.app")
@section ("no_sidebar", "")

@section ("title", "Reset Password")

@php
  $status ??= null;

  $states = [
    "success" => [
      "icon" => "check",
      "tone" => "bg-success-50 text-success-700",
      "title" => "Password Reset!",
      "message" => "Your password has been successfully reset. You may now return to the OJTrack app and sign in with your new password.",
    ],
    "invalid-or-expired" => [
      "icon" => "schedule",
      "tone" => "bg-warning-50 text-warning-700",
      "title" => "Link Expired",
      "message" => "This password reset link is invalid or has expired. Return to the OJTrack app and request a new one.",
    ],
    "invalid" => [
      "icon" => "link_off",
      "tone" => "bg-danger-50 text-danger-700",
      "title" => "Invalid Link",
      "message" => "This password reset link is not valid. Check that you opened the latest email, or request a new link from the OJTrack app.",
    ],
  ];

  $state = $status ? ($states[$status] ?? null) : null;
@endphp

@section ("content")
  <main class="flex min-h-screen items-center justify-center bg-background p-6">
    <div class="w-full max-w-md rounded-2xl bg-surface p-8 shadow-lg sm:p-10">
      @if ($state)
        <div class="text-center">
          <div class="mx-auto mb-5 flex size-16 items-center justify-center rounded-full {{ $state["tone"] }}">
            <span class="material-symbols-outlined material-symbols-2xl" aria-hidden="true">
              {{ $state["icon"] }}
            </span>
          </div>

          <h1 class="mb-3 text-2xl font-bold text-text">{{ $state["title"] }}</h1>

          <p class="leading-relaxed text-text-muted">{{ $state["message"] }}</p>
        </div>
      @else
        <img src="{{ asset("images/logo.png") }}" alt="{{ config("app.name") }}" class="mx-auto mb-6 size-16 object-contain">

        <div class="mb-8 text-center">
          <div class="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-primary-50 text-primary-700">
            <span class="material-symbols-outlined material-symbols-2xl" aria-hidden="true">
              lock_reset
            </span>
          </div>

          <h1 class="mb-3 text-2xl font-bold text-text">Reset Password</h1>

          <p class="leading-relaxed text-text-muted">Enter a new password for your account.</p>
        </div>

        <x-form.form :action="route('password.reset.submit')" class="space-y-4">
          <input type="hidden" name="id" value="{{ $id ?? old('id') }}">
          <input type="hidden" name="token" value="{{ $token ?? old('token') }}">

          <x-fields.password field="new_password" secure />
          <x-fields.password field="confirm_password" secure />

          <x-form.submit text="Reset Password" loading-text="Resetting password..." class="w-full" />
        </x-form.form>
      @endif

      <div class="mt-8 border-t border-border-muted pt-6 text-center text-sm text-text-subtle">
        &copy; {{ date("Y") }} {{ config("app.name") }}
      </div>
    </div>
  </main>
@endsection