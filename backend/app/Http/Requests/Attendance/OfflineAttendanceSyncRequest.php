<?php

namespace App\Http\Requests\Attendance;

use App\Http\Requests\BaseApiRequest;
use Illuminate\Validation\Validator;

class OfflineAttendanceSyncRequest extends BaseApiRequest {
  public function authorize(): bool {
    return $this->user()?->role === \App\Enums\UserRole::STUDENT;
  }

  public function rules(): array {
    return [
      'localId' => ['required', 'uuid'],

      'date' => ['required', 'date_format:Y-m-d'],

      'ojtId' => ['required', 'integer', 'exists:student_ojts,id'],

      'slots' => [
        'required',
        'array:morningIn,morningOut,afternoonIn,afternoonOut',
      ],

      'slots.morningIn' => ['nullable', 'regex:/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/'],
      'slots.morningOut' => ['nullable', 'regex:/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/'],
      'slots.afternoonIn' => ['nullable', 'regex:/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/'],
      'slots.afternoonOut' => ['nullable', 'regex:/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/'],

      'deviceRecordedAt' => ['required', 'date'],
    ];
  }

  public function after(): array {
    return [
      function (Validator $validator) {
        $slots = $this->input('slots', []);

        if (
          is_array($slots) &&
          collect($slots)->filter(fn($time) => $time !== null)->isEmpty()
        ) {
          $validator->errors()->add(
            'slots',
            'At least one attendance slot must contain a time.'
          );
        }
      },
    ];
  }
}
