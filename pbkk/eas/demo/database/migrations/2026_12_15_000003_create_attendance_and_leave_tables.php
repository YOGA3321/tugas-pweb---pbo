<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('office_location_id')->nullable()->constrained('office_locations')->nullOnDelete();
            $table->date('date');
            $table->timestamp('clock_in_at')->nullable();
            $table->timestamp('clock_out_at')->nullable();
            $table->string('work_type', 20)->default('WFO');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->float('accuracy_meters')->nullable();
            $table->float('distance_meters')->nullable();
            $table->text('location_address')->nullable();
            $table->decimal('checkout_latitude', 10, 7)->nullable();
            $table->decimal('checkout_longitude', 10, 7)->nullable();
            $table->float('checkout_accuracy_meters')->nullable();
            $table->float('checkout_distance_meters')->nullable();
            $table->text('checkout_address')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->string('location_label', 120)->nullable();
            $table->boolean('is_location_suspicious')->default(false);
            $table->text('suspicion_reason')->nullable();
            $table->timestamp('sampled_at')->nullable();
            $table->string('status', 60)->default('Hadir');
            $table->float('face_confidence')->nullable();
            $table->string('face_snapshot_path')->nullable();
            $table->string('timezone', 60)->default('Asia/Jakarta');
            $table->timestamps();

            $table->unique(['user_id', 'date']);
        });

        Schema::create('work_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('work_attendance_id')->constrained('work_attendances')->cascadeOnDelete();
            $table->text('plan_description');
            $table->text('realisasi_description')->nullable();
            $table->timestamps();
        });

        Schema::create('leave_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->unsignedInteger('default_quota')->default(12);
            $table->boolean('requires_attachment')->default(false);
            $table->boolean('is_paid')->default(true);
            $table->timestamps();
        });

        Schema::create('user_leave_quotas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('leave_type_id')->constrained('leave_types')->cascadeOnDelete();
            $table->unsignedSmallInteger('year');
            $table->unsignedInteger('total_quota');
            $table->unsignedInteger('used_days')->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'leave_type_id', 'year']);
        });

        Schema::create('leave_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('leave_type_id')->constrained('leave_types')->cascadeOnDelete();
            $table->date('start_date');
            $table->date('end_date');
            $table->unsignedInteger('total_days');
            $table->text('reason');
            $table->string('attachment_path')->nullable();
            $table->string('status', 20)->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('review_note')->nullable();
            $table->timestamps();
        });

        Schema::create('attendance_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 100);
            $table->text('description');
            $table->json('meta')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_audit_logs');
        Schema::dropIfExists('leave_requests');
        Schema::dropIfExists('user_leave_quotas');
        Schema::dropIfExists('leave_types');
        Schema::dropIfExists('work_activities');
        Schema::dropIfExists('work_attendances');
    }
};
