<?php

namespace App\Http\Requests\Attendance;

use App\Enums\UserRole;
use App\Http\Requests\BaseApiRequest;
use Illuminate\Validation\Validator;

class UpdateAttendanceRequest extends BaseApiRequest {
  public function authorize(): bool {
    $user = $this->user();

    return $user?->role === UserRole::STUDENT;
  }

  public function rules(): array {
    $timeRule = ['sometimes', 'nullable', 'regex:/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/'];

    return [
      'morningIn' => $timeRule,
      'morningOut' => $timeRule,
      'afternoonIn' => $timeRule,
      'afternoonOut' => $timeRule,
    ];
  }

  public function after(): array {
    return [
      function (Validator $validator): void {
        if (!collect([
          'morningIn',
          'morningOut',
          'afternoonIn',
          'afternoonOut',
        ])->contains(fn(string $slot): bool => $this->exists($slot))) {
          $validator->errors()->add(
            'attendance',
            'At least one attendance time must be provided.'
          );
        }
      },
    ];
  }
}
