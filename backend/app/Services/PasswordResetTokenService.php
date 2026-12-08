<?php

namespace App\Services;

use App\Constants\PasswordResetTokenConstants;
use App\Models\PasswordResetToken;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PasswordResetTokenService {
  private const TOKEN_EXPIRATION_MINUTES = PasswordResetTokenConstants::EXPIRATION_MINUTES;
  private const RESEND_COOLDOWN_MINUTES = PasswordResetTokenConstants::RESEND_COOLDOWN_MINUTES;

  public function generate(User $user): string {
    return DB::transaction(function () use ($user) {
      $resetToken = PasswordResetToken::where(
        'user_id',
        $user->getKey()
      )->lockForUpdate()->first();

      if (
        $resetToken?->getAttribute('resend_available_at')?->isFuture()
      ) {
        throw ValidationException::withMessages([
          'email' => ['Please wait before requesting another password reset link.'],
        ]);
      }

      $token = Str::random(64);

      PasswordResetToken::updateOrCreate(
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
    $resetToken = PasswordResetToken::where(
      'user_id',
      $user->getKey()
    )->first();

    return $resetToken?->resend_available_at?->toISOString();
  }

  public function consume(User $user, string $token): bool {
    return DB::transaction(function () use ($user, $token) {
      $resetToken = PasswordResetToken::where(
        'user_id',
        $user->getKey()
      )->lockForUpdate()->first();

      if (!$resetToken) {
        return false;
      }

      if ($resetToken->getAttribute('expires_at')->isPast()) {
        $resetToken->delete();

        return false;
      }

      if (!hash_equals(
        $resetToken->getAttribute('token'),
        hash('sha256', $token)
      )) {
        return false;
      }

      $resetToken->delete();

      return true;
    });
  }
}