<?php

namespace App\Http\Requests\Web\Auth;

use App\Rules\AuthRules;
use Illuminate\Foundation\Http\FormRequest;

class ResetPasswordRequest extends FormRequest {
  public function authorize(): bool {
    return true;
  }

  public function rules(): array {
    return [
      "id" => ["required", "integer"],
      "token" => ["required", "string"],
      "new_password" => AuthRules::newPassword(),
      "confirm_password" => AuthRules::confirmPassword(sameAs: "new_password"),
    ];
  }
}
