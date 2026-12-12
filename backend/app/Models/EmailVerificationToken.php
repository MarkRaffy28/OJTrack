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
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereExpiresAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereResendAvailableAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereToken($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|EmailVerificationToken whereUserId($value)
 * @mixin \Eloquent
 */
class EmailVerificationToken extends Model {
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
