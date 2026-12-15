<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('overtime_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->date('overtime_date');
            $table->time('planned_start_time');
            $table->time('planned_end_time');
            $table->unsignedInteger('max_duration_minutes')->default(180);
            $table->text('reason');
            $table->string('source', 20)->default('employee'); // employee | hrd_assigned
            $table->string('status', 25)->default('pending'); // pending | approved | rejected | completed | missed_checkout
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->string('review_note')->nullable();

            $table->foreignId('office_location_id')->nullable()->constrained('office_locations')->nullOnDelete();
            $table->timestamp('clock_in_at')->nullable();
            $table->timestamp('clock_out_at')->nullable();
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
            $table->string('location_label', 120)->nullable();
            $table->boolean('is_location_suspicious')->default(false);
            $table->text('suspicion_reason')->nullable();
            $table->float('face_confidence')->nullable();
            $table->string('face_snapshot_path')->nullable();
            $table->text('realisasi_description')->nullable();
            $table->unsignedInteger('overtime_minutes')->default(0);
            $table->string('timezone', 60)->default('Asia/Jakarta');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('overtime_requests');
    }
};
