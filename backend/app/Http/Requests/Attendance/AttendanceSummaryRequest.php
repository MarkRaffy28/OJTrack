<?php

namespace App\Http\Requests\Attendance;

use Illuminate\Foundation\Http\FormRequest;

class AttendanceSummaryRequest extends FormRequest {
  public function authorize(): bool {
    return true;
  }

  public function rules(): array {
    return [
      'range' => ['nullable', 'string', 'in:all,month,week,date_range'],
      'start_date' => ['nullable', 'date_format:Y-m-d', 'required_if:range,date_range'],
      'end_date' => ['nullable', 'date_format:Y-m-d', 'required_if:range,date_range', 'after_or_equal:start_date'],
      'student_id' => ['nullable', 'integer', 'exists:users,id'],
    ];
  }
}
