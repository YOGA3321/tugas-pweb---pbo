<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_face_data', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('driver', 30)->default('browser');
            $table->longText('face_descriptor')->nullable();
            $table->string('person_id', 120)->nullable();
            $table->string('persisted_face_id', 120)->nullable();
            $table->string('image_path')->nullable();
            $table->float('quality_score')->nullable();
            $table->string('status', 30)->default('scanned');
            $table->text('error_message')->nullable();
            $table->timestamp('last_scanned_at')->nullable();
            $table->timestamps();
        });

        Schema::create('work_schedules', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->time('start_time');
            $table->time('end_time');
            $table->json('work_days');
            $table->unsignedInteger('late_tolerance_minutes')->default(20);
            $table->unsignedInteger('early_access_minutes')->default(30);
            $table->boolean('is_active')->default(false);
            $table->timestamps();
        });

        Schema::create('national_holidays', function (Blueprint $table) {
            $table->id();
            $table->date('date')->unique();
            $table->string('name', 150);
            $table->string('type', 50)->default('National Holiday');
            $table->boolean('is_holiday')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('national_holidays');
        Schema::dropIfExists('work_schedules');
        Schema::dropIfExists('user_face_data');
    }
};
