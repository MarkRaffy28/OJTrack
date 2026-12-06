<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  /**
   * Run the migrations.
   */
  public function up(): void {
    Schema::create('attendance_syncs', function (Blueprint $table) {
      $table->id();
      $table->uuid('local_id')->unique();

      $table->foreignId('attendance_id')
        ->constrained('attendance')
        ->cascadeOnDelete();

      $table->foreignId('student_id')
        ->constrained('users')
        ->cascadeOnDelete();

      $table->string('payload_hash', 64);

      $table->timestamp('device_recorded_at')->nullable();
      $table->timestamp('server_received_at')->useCurrent();

      $table->timestamps();
    });
  }

  /**
   * Reverse the migrations.
   */
  public function down(): void {
    Schema::dropIfExists('attendance_syncs');
  }
};
