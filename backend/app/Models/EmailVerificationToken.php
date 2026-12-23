<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @mixin IdeHelperEmailVerificationToken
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
