<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $user_id
 * @property string $token
 * @property \Illuminate\Support\Carbon $expires_at
 * @property \Illuminate\Support\Carbon|null $resend_available_at
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @property-read \App\Models\User|null $user
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereExpiresAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereResendAvailableAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereToken($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PasswordResetToken whereUserId($value)
 * @mixin \Eloquent
 */
class PasswordResetToken extends Model {
  public function getFillable(): array {
    return [
      'user_id',
      'token',
      'expires_at',
      'resend_available_at',
    ];
  }

  protected function casts(): array {
    return [
      'expires_at' => 'datetime',
      'resend_available_at' => 'datetime',
    ];
  }

  public function user(): BelongsTo {
    return $this->belongsTo(User::class);
  }
}