<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  /**
   * Run the migrations.
   */
  public function up(): void {
    Schema::create('app_versions', function (Blueprint $table) {
      $table->id();

      $table->string('latest_version', 20)->default('1.0.0');
      $table->unsignedInteger('latest_build')->default(1);
      $table->string('minimum_version', 20)->default('1.0.0');
      $table->unsignedInteger('minimum_build')->default(1);

      $table->string('web_url')->default('https://web.ojtrack.online');
      $table->string('download_url')->nullable();
      $table->text('release_notes')->nullable();

      $table->boolean('is_active')->default(true)->index();

      $table->timestamps();
    });
  }

  /**
   * Reverse the migrations.
   */
  public function down(): void {
    Schema::dropIfExists('app_versions');
  }
};
