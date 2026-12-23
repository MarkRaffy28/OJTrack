<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  /**
   * Run the migrations.
   */
  public function up(): void {
    Schema::create('offices', function (Blueprint $table) {
      $table->id();

      $table->string('name', 150)->unique();
      $table->string('address', 255)->nullable();
      $table->string('contact_email', 150)->nullable();
      $table->string('contact_phone', 20)->nullable();

      $table->time('morning_in')->default('07:30:00');
      $table->time('morning_out')->default('12:00:00');
      $table->time('afternoon_in')->default('13:00:00');
      $table->time('afternoon_out')->default('17:00:00');
      $table->time('overtime_cutoff')->default('17:30:00');
      $table->unsignedSmallInteger('overtime_minutes')->default(15);
      $table->boolean('allow_saturday_attendance')->default(false);
      $table->boolean('allow_sunday_attendance')->default(false);

      $table->softDeletes();
      $table->timestamps();

      $table->index('name');
      $table->index('contact_email');
      $table->index('contact_phone');
    });
  }

  /**
   * Reverse the migrations.
   */
  public function down(): void {
    Schema::dropIfExists('offices');
  }
};
