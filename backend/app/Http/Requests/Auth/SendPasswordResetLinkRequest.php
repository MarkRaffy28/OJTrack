<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\BaseApiRequest;
use App\Rules\UserRules;

class SendPasswordResetLinkRequest extends BaseApiRequest {
  public function authorize(): bool {
    return true;
  }

  public function rules(): array {
    return [
      "email" => UserRules::email(unique: false),
    ];
  }
}
