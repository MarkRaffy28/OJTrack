<?php

namespace App\Services;

use App\Constants\EmailVerificationTokenConstants;
use App\Models\EmailVerificationToken;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class EmailVerificationTokenService {
  private const TOKEN_EXPIRATION_MINUTES = EmailVerificationTokenConstants::EXPIRATION_MINUTES;
  private const RESEND_COOLDOWN_MINUTES = EmailVerificationTokenConstants::RESEND_COOLDOWN_MINUTES;

  public function generate(User $user): string {
    return DB::transaction(function () use ($user) {
      $verificationToken = EmailVerificationToken::where(
        'user_id',
        $user->getKey()
      )->lockForUpdate()->first();

      if (
        $verificationToken?->getAttribute('resend_available_at')?->isFuture()
      ) {
        throw ValidationException::withMessages([
          'email' => ['Please wait before requesting another verification link.'],
        ]);
      }

      $token = Str::random(64);

      EmailVerificationToken::updateOrCreate(
        ['user_id' => $user->getKey()],
        [
          'token' => hash('sha256', $token),
          'expires_at' => now()->addMinutes(self::TOKEN_EXPIRATION_MINUTES),
          'resend_available_at' => now()->addMinutes(self::RESEND_COOLDOWN_MINUTES),
        ]
      );

      return $token;
    });
  }

  public function getResendAvailableAt(User $user): ?string {
    $verificationToken = EmailVerificationToken::where(
      'user_id',
      $user->getKey()
    )->first();

    return $verificationToken?->resend_available_at?->toISOString();
  }

  public function consume(User $user, string $token): bool {
    return DB::transaction(function () use ($user, $token) {
      $verificationToken = EmailVerificationToken::where(
        'user_id',
        $user->getKey()
      )->lockForUpdate()->first();

      if (!$verificationToken) {
        return false;
      }

      if ($verificationToken->getAttribute('expires_at')->isPast()) {
        $verificationToken->delete();
        return false;
      }

      if (!hash_equals(
        $verificationToken->getAttribute('token'),
        hash('sha256', $token)
      )) {
        return false;
      }

      $verificationToken->delete();

      return true;
    });
  }
}