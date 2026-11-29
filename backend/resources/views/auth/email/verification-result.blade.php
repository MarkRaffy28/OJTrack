@extends("layouts.app")

@section("title", "Email Verification")
@section("no_sidebar", "")

@section("content")
  <main class="flex min-h-screen items-center justify-center bg-background p-6">
    <div class="w-full max-w-md rounded-2xl bg-surface p-10 text-center shadow-lg">
      @if ($status === "success")
        <div class="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-success-50 text-success-700">
          <span class="material-symbols-outlined material-symbols-2xl" aria-hidden="true">
            check
          </span>
        </div>

        <h1 class="mb-3 text-2xl font-bold text-text">Email Verified!</h1>

        <p class="leading-relaxed text-text-muted">
          Your email address has been successfully verified. You may now return to the OJTrack app and continue.
        </p>
      @elseif ($status === "already-verified")
        <div class="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-primary-50 text-primary-700">
          <span class="material-symbols-outlined material-symbols-2xl" aria-hidden="true">
            check
          </span>
        </div>

        <h1 class="mb-3 text-2xl font-bold text-text">Already Verified</h1>

        <p class="leading-relaxed text-text-muted">
          Your email address has already been verified. You may return to the OJTrack app.
        </p>
      @elseif ($status === "invalid-or-expired")
        <div class="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-warning-50 text-warning-700">
          <span class="material-symbols-outlined material-symbols-2xl" aria-hidden="true">
            schedule
          </span>
        </div>

        <h1 class="mb-3 text-2xl font-bold text-text">Link Expired</h1>

        <p class="leading-relaxed text-text-muted">
          This verification link is invalid or has expired. Return to the OJTrack app and request a new one.
        </p>
      @elseif ($status === "invalid")
        <div class="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-danger-50 text-danger-700">
          <span class="material-symbols-outlined material-symbols-2xl" aria-hidden="true">
            link_off
          </span>
        </div>

        <h1 class="mb-3 text-2xl font-bold text-text">Invalid Link</h1>

        <p class="leading-relaxed text-text-muted">
          This verification link is not valid. Check that you opened the latest email, or request a new link from the OJTrack app.
        </p>
      @endif

      <div class="mt-8 border-t border-border-muted pt-6 text-sm text-text-subtle">
        &copy; {{ date("Y") }} {{ config("app.name") }}
      </div>
    </div>
  </main>
@endsection
