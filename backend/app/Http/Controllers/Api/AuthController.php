<?php

namespace App\Http\Controllers\Api;

use App\Enums\AccountStatus;
use App\Enums\ActivityAction;
use App\Exceptions\InvalidCredentialsException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterStudentRequest;
use App\Http\Requests\Auth\RegisterSupervisorRequest;
use App\Http\Requests\Auth\SendPasswordResetLinkRequest;
use App\Http\Resources\UserResource;
use App\Mail\EmailActionLinkMail;
use App\Models\User;
use App\Services\ActivityService;
use App\Services\EmailVerificationTokenService;
use App\Services\PasswordResetTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;
use LogicException;

class AuthController extends Controller {
  public function __construct(
    private readonly ActivityService $activityService,
    private readonly EmailVerificationTokenService $emailVerificationTokenService,
    private readonly PasswordResetTokenService $passwordResetTokenService,
  ) {
  }

  public function login(LoginRequest $request): JsonResponse {
    $identifier = $request->validated('identifier');
    $password = $request->validated('password');

    $user = User::query()
      ->where('user_id', $identifier)
      ->orWhere('username', $identifier)
      ->orWhere('email', $identifier)
      ->first();

    if (!$user || !Hash::check($password, $user->password)) {
      throw new InvalidCredentialsException("Invalid credentials.");
    }

    $this->activityService->log($user, ActivityAction::USER_LOGGED_IN, $user);

    $user->loadMissing([
      'studentDetail',
      'instructorDetail',
      'supervisorDetail.office',
      'emergencyContacts',
    ]);

    $token = $user->createToken("auth-token")->plainTextToken;

    return response()->json([
      'accessToken' => $token,
      'tokenType' => 'Bearer',
      'user' => new UserResource($user),
    ]);
  }

  public function registerStudent(RegisterStudentRequest $request): JsonResponse {
    $user = $request->user();
    $data = $request->validated();

    $updatedUser = DB::transaction(function () use ($user, $data) {
      if ($user->status !== AccountStatus::PRE_ACTIVATED) {
        throw new LogicException('This account is not available for registration.');
      }

      $studentDetail = $user->studentDetail;

      if (!$studentDetail) {
        throw new LogicException("This student doesn't have Student Detail yet.");
      }

      $user->update([
        'password' => Hash::make($data['newPassword']),
        'username' => $data['username'],
        'first_name' => $data['firstName'],
        'middle_name' => $data['middleName'] ?? null,
        'last_name' => $data['lastName'],
        'extension_name' => $data['extensionName'] ?? null,
        'birth_date' => $data['birthDate'],
        'gender' => $data['gender'],
        'home_address' => $data['homeAddress'],
        'present_address' => $data['presentAddress'],
        'contact_number' => $data['contactNumber'],
        'email' => $data['email'],
        'status' => AccountStatus::ACTIVE,
        'activated_at' => now(),
      ]);

      $emergencyContact = $data['emergencyContact'];

      $user->emergencyContacts()->updateOrCreate(
        ['is_primary' => true],
        [
          'name' => $emergencyContact['name'],
          'relationship' => $emergencyContact['relationship'],
          'contact_number' => $emergencyContact['contactNumber'],
          'address' => $emergencyContact['address'],
        ],
      );

      return $user->load(['studentDetail', 'emergencyContacts']);
    });

    $this->activityService->log($updatedUser, ActivityAction::USER_REGISTERED, $updatedUser);

    return response()->json([
      'user' => new UserResource($updatedUser),
    ]);
  }

  public function registerSupervisor(RegisterSupervisorRequest $request): JsonResponse {
    $user = $request->user();
    $data = $request->validated();

    if ($user->status !== AccountStatus::PRE_ACTIVATED) {
      throw new LogicException('This account is not available for registration.');
    }

    $supervisorDetail = $user->supervisorDetail;

    if (!$supervisorDetail || !$supervisorDetail->office_id) {
      throw new LogicException('This supervisor account has not been assigned an office.');
    }

    $user->update([
      'password' => Hash::make($data['newPassword']),
      'username' => $data['username'],
      'first_name' => $data['firstName'],
      'middle_name' => $data['middleName'] ?? null,
      'last_name' => $data['lastName'],
      'extension_name' => $data['extensionName'] ?? null,
      'birth_date' => $data['birthDate'],
      'gender' => $data['gender'],
      'home_address' => $data['homeAddress'],
      'present_address' => $data['presentAddress'],
      'contact_number' => $data['contactNumber'],
      'email' => $data['email'],
      'status' => AccountStatus::ACTIVE,
      'activated_at' => now(),
    ]);

    $user->load('supervisorDetail.office');

    $this->activityService->log($user, ActivityAction::USER_REGISTERED, $user);

    return response()->json([
      'user' => new UserResource($user),
    ]);
  }

  public function sendEmailVerificationLink(Request $request): JsonResponse {
    $user = $request->user();

    if ($user->hasVerifiedEmail()) {
      return response()->json([
        'message' => 'Email address is already verified.',
      ], 422);
    }

    try {
      $token = $this->emailVerificationTokenService->generate($user);
    } catch (ValidationException $exception) {
      return response()->json([
        'message' => $exception->getMessage(),
        'resendAvailableAt' => $this->emailVerificationTokenService
          ->getResendAvailableAt($user),
      ]);
    }

    $verificationUrl = route('verification.verify', [
      'id' => $user->getKey(),
      'token' => $token,
    ]);

    Mail::to($user->email)->send(
      new EmailActionLinkMail(
        name: $user->first_name,
        title: 'Verify Your Email',
        description: 'Click the button below to verify your email address.',
        actionLabel: 'Verify Email Address',
        actionUrl: $verificationUrl,
      )
    );

    $resendAvailableAt = $this->emailVerificationTokenService->getResendAvailableAt($user);

    return response()->json([
      'resendAvailableAt' => $resendAvailableAt,
    ]);
  }

  public function sendPasswordResetLink(SendPasswordResetLinkRequest $request): JsonResponse {
    $validated = $request->validated();

    $user = User::where('email', $validated['email'])->first();

    if (!$user) {
      throw new LogicException('No account found with that email address.');
    }

    if (!$user->hasVerifiedEmail()) {
      throw new LogicException('Please verify your email address first.');
    }

    try {
      $token = $this->passwordResetTokenService->generate($user);
    } catch (ValidationException $exception) {
      return response()->json([
        'message' => $exception->getMessage(),
        'resendAvailableAt' => $this->passwordResetTokenService
          ->getResendAvailableAt($user),
      ]);
    }

    $resetUrl = route('password.reset', [
      'id' => $user->getKey(),
      'token' => $token,
    ]);

    Mail::to($user->email)->send(
      new EmailActionLinkMail(
        name: $user->first_name,
        title: 'Reset Your Password',
        description: 'Click the button below to reset your OJTrack password.',
        actionLabel: 'Reset Password',
        actionUrl: $resetUrl,
      )
    );

    $resendAvailableAt = $this->passwordResetTokenService->getResendAvailableAt($user);

    return response()->json([
      'resendAvailableAt' => $resendAvailableAt,
    ]);
  }

  public function changePassword(ChangePasswordRequest $request): JsonResponse {
    $user = $request->user();
    $data = $request->validated();

    if (!Hash::check($data['currentPassword'], $user->password)) {
      throw new LogicException('The current password is incorrect.');
    }

    if (Hash::check($data['newPassword'], $user->password)) {
      throw new LogicException('The new password must be different from your current password.');
    }

    $user->update([
      // User::$casts hashes password assignments. Pass the plain value here
      // so it is hashed exactly once by the model cast.
      'password' => $data['newPassword'],
    ]);

    return response()->json([
      'message' => 'Password changed successfully.',
    ]);
  }

  public function me(Request $request): JsonResponse {
    $user = $request->user();
  
    $user->loadMissing([
      'studentDetail',
      'instructorDetail',
      'supervisorDetail.office',
      'emergencyContacts',
    ]);

    return response()->json([
      'user' => new UserResource($user),
    ]);
  }

  public function logout(Request $request): JsonResponse {
    $user = $request->user();
    $token = $user->currentAccessToken();

    if ($token instanceof PersonalAccessToken) {
      $token->delete();
    }

    $this->activityService->log($user, ActivityAction::USER_LOGGED_OUT, $user);

    return response()->json([
      'message' => 'Logged out successfully.',
    ]);
  }
}
