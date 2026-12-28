<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentOjtResource extends JsonResource {
  public function toArray(Request $request): array {
    $ojt = $this->whenLoaded('ojt');

    return [
      'id' => $this->id,

      'student' => $this->whenLoaded('student', fn() => [
        'id' => $this->student->id,
        'profilePicture' => $this->student->profile_picture_base64,
        'fullName' => $this->student->full_name,
        'userId' => $this->student->user_id,
        'role' => $this->student->role?->value ?? $this->student->role,
      ]),

      'supervisor' => $this->whenLoaded('supervisor', fn() => [
        'id' => $this->supervisor->id,
        'profilePicture' => $this->supervisor->profile_picture_base64,
        'fullName' => $this->supervisor->full_name,
        'contactNumber' => $this->supervisor->contact_number,
        'email' => $this->supervisor->email,
        'role' => $this->supervisor->role?->value ?? $this->supervisor->role,
        'supervisorDetail' => $this->supervisor->whenLoaded('supervisorDetail', fn() => [
          'position' => $this->supervisor->supervisorDetail->position,
        ]),
      ]),

      'office' => OfficeResource::make($this->whenLoaded('office')),
      'academicYear' => $ojt?->academic_year,
      'term' => $ojt?->term?->value ?? $ojt?->term,
      'requiredHours' => (float) $this->required_hours,
      'renderedHours' => (float) $this->rendered_hours,
      'status' => $this->status?->value ?? $this->status,
      'startDate' => $ojt?->start_date?->format('Y-m-d'),
      'endDate' => $ojt?->end_date?->format('Y-m-d'),
    ];
  }
}
