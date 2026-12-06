<?php

namespace App\Http\Requests\Attendance;

use App\Http\Requests\BaseApiRequest;
use Illuminate\Validation\Rule;

class ManualAttendanceRequest extends BaseApiRequest {
  public function authorize(): bool {
    return true;
  }

  public function rules(): array {
    return [
      'slot' => [
        'sometimes',
        'string',
        Rule::in(['morningIn', 'morningOut', 'afternoonIn', 'afternoonOut']),
      ],
    ];
  }
}
