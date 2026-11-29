<?php

namespace App\Http\Controllers\Web;

use App\Enums\AccountStatus;
use App\Enums\ActivityAction;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Web\Auth\LoginRequest;
use App\Http\Requests\Web\Auth\ResetPasswordRequest;
use App\Models\PasswordResetToken;
use App\Models\User;
use App\Services\ActivityService;
use App\Services\EmailVerificationTokenService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use LogicException;

class AuthController extends Controller {
  public function __construct(
    private readonly EmailVerificationTokenService $emailVerificationTokenService,
    private readonly ActivityService $activityService,
  ) {
  }

  public function index() {
    if (Auth::check()) {
      $user = Auth::user();
      if ($user->role === UserRole::INSTRUCTOR && $user->status === AccountStatus::PRE_ACTIVATED) {
        return redirect()->route("register");
      }
      return redirect()->route("{$user->role->value}.dashboard");
    }
    return view("auth.login");
  }

  public function store(LoginRequest $request) {
    $identifier = $request->validated('identifier');
    $password = $request->validated('password');

    $user = User::query()
      ->where('user_id', $identifier)
      ->orWhere('username', $identifier)
      ->orWhere('email', $identifier)
      ->first();

    if (!$user || !Hash::check($password, $user->password)) {
      return back()
        ->withInput($request->only('identifier'))
        ->with('error', 'Invalid credentials.');
    }

    $allowedRoles = [UserRole::ADMIN, UserRole::INSTRUCTOR, UserRole::SUPERVISOR, UserRole::SUPER_ADMIN];

    if (!in_array($user->role, $allowedRoles)) {
      return back()
        ->withInput($request->only('identifier'))
        ->with('error', 'Access denied. Please use the mobile app.');
    }

    Auth::login($user);

    $this->activityService->log($user, ActivityAction::USER_LOGGED_IN, $user);

    $request->session()->regenerate();

    if ($user->role === UserRole::INSTRUCTOR && $user->status === AccountStatus::PRE_ACTIVATED) {
      return redirect()->route('register')
        ->with('info', 'Please complete your instructor registration to activate your account.');
    }

    return redirect()->intended(
      route("{$user->role->value}.dashboard")
    )->with("success", "Welcome back, " . ($user->name ?? $user->username) . "!");
  }

  public function showRegister(): View|RedirectResponse {
    $user = Auth::user();

    if ($user->role !== UserRole::INSTRUCTOR) {
      abort(403, 'Web registration is only available for instructors.');
    }

    if ($user->status !== AccountStatus::PRE_ACTIVATED) {
      return redirect()->route("{$user->role->value}.dashboard");
    }

    if (!$user->instructorDetail) {
      throw new LogicException('This instructor account has not been assigned an instructor detail.');
    }

    return view('auth.register', compact('user'));
  }

  public function registerInstructor(Request $request) {
    $user = Auth::user();

    if ($user->role !== UserRole::INSTRUCTOR) {
      abort(403, 'Web registration is only available for instructors.');
    }

    if ($user->status !== AccountStatus::PRE_ACTIVATED) {
      return redirect()->route("{$user->role->value}.dashboard");
    }

    if (!$user->instructorDetail) {
      throw new LogicException('This instructor account has not been assigned an instructor detail.');
    }

    $validated = $request->validate([
      'username' => ['required', 'string', 'max:255', Rule::unique('users', 'username')->ignore($user->id)],
      'password' => ['required', 'string', 'min:8', 'confirmed'],
      'first_name' => ['required', 'string', 'max:255'],
      'middle_name' => ['nullable', 'string', 'max:255'],
      'last_name' => ['required', 'string', 'max:255'],
      'extension_name' => ['nullable', 'string', 'max:255'],
      'birth_date' => ['required', 'date'],
      'gender' => ['required', 'string', 'in:Male,Female,Other'],
      'home_address' => ['required', 'string'],
      'present_address' => ['required', 'string'],
      'contact_number' => ['required', 'string'],
      'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
    ]);

    $user->update([
      'password' => Hash::make($validated['password']),
      'username' => $validated['username'],
      'first_name' => $validated['first_name'],
      'middle_name' => $validated['middle_name'] ?? null,
      'last_name' => $validated['last_name'],
      'extension_name' => $validated['extension_name'] ?? null,
      'birth_date' => $validated['birth_date'],
      'gender' => $validated['gender'],
      'home_address' => $validated['home_address'],
      'present_address' => $validated['present_address'],
      'contact_number' => $validated['contact_number'],
      'email' => $validated['email'],
      'status' => AccountStatus::ACTIVE,
      'activated_at' => now(),
    ]);

    $this->activityService->log($user, ActivityAction::USER_ACTIVATED, $user);

    return redirect()
      ->route('instructor.dashboard')
      ->with("success", "Registration completed successfully. Welcome to " . config("app.name") . "!");
  }

  public function verifyEmail(int $id, string $token) {
    $user = User::find($id);

    if (!$user) {
      return view('auth.email.verification-result', [
        'status' => 'invalid',
      ]);
    }

    if ($user->hasVerifiedEmail()) {
      return view('auth.email.verification-result', [
        'status' => 'already-verified',
      ]);
    }

    if (!$this->emailVerificationTokenService->consume($user, $token)) {
      return view('auth.email.verification-result', [
        'status' => 'invalid-or-expired',
      ]);
    }

    $user->markEmailAsVerified();

    return view('auth.email.verification-result', [
      'status' => 'success',
    ]);
  }

  public function showPasswordResetForm(int $id, string $token) {
    $resetToken = PasswordResetToken::where('user_id', $id)->first();

    $isValid = $resetToken
      && !$resetToken->getAttribute('expires_at')->isPast()
      && hash_equals(
        $resetToken->getAttribute('token'),
        hash('sha256', $token)
      );

    if (!$isValid) {
      return view('auth.email.password-reset', [
        'status' => 'invalid-or-expired',
        'id' => $id,
        'token' => null,
      ]);
    }

    return view('auth.email.password-reset', [
      'status' => 'valid',
      'id' => $id,
      'token' => $token,
    ]);
  }

  public function resetPassword(ResetPasswordRequest $request) {
    $validated = $request->validated();

    return DB::transaction(function () use ($validated) {
      $resetToken = PasswordResetToken::where(
        'user_id',
        $validated['id']
      )->lockForUpdate()->first();

      if (
        !$resetToken ||
        $resetToken->getAttribute('expires_at')->isPast() ||
        !hash_equals(
          $resetToken->getAttribute('token'),
          hash('sha256', $validated['token'])
        )
      ) {
        return view('auth.email.password-reset', [
          'status' => 'invalid-or-expired',
          'id' => $validated['id'],
          'token' => null,
        ]);
      }

      $user = $resetToken->user;

      if (!$user) {
        $resetToken->delete();

        return view('auth.email.password-reset', [
          'status' => 'invalid-or-expired',
          'id' => $validated['id'],
          'token' => null,
        ]);
      }

      $user->forceFill([
        'password' => Hash::make($validated['new_password']),
        'remember_token' => Str::random(60),
      ])->save();

      $resetToken->delete();

      $this->activityService->log($user, ActivityAction::USER_PASSWORD_RESET, $user);

      return view('auth.email.password-reset', [
        'status' => 'success',
        'id' => $validated['id'],
        'token' => null,
      ]);
    });
  }
  public function logout() {
    $user = Auth::user();
    if ($user) {
      $this->activityService->log($user, ActivityAction::USER_LOGGED_OUT, $user);
    }

    Auth::logout();

    request()->session()->invalidate();
    request()->session()->regenerateToken();

    return redirect()->route('login');
  }
}
