<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->string('slug', 60)->unique();
            $table->string('description')->nullable();
            $table->json('permissions')->nullable();
            $table->boolean('is_system')->default(false);
            $table->timestamps();
        });

        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('code', 20)->unique();
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('office_locations', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('address');
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->unsignedInteger('radius_meters')->default(150);
            $table->string('allowed_ip_prefix', 60)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('role_id')->nullable()->after('id')->constrained('roles')->nullOnDelete();
            $table->foreignId('department_id')->nullable()->after('role_id')->constrained('departments')->nullOnDelete();
            $table->string('employee_code', 40)->nullable()->unique()->after('department_id');
            $table->string('phone', 30)->nullable()->after('email');
            $table->string('position', 100)->nullable()->after('phone');
            $table->string('status', 20)->default('active')->after('position');
            $table->string('timezone', 60)->default('Asia/Jakarta')->after('status');
            $table->json('theme_preference')->nullable()->after('timezone');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('role_id');
            $table->dropConstrainedForeignId('department_id');
            $table->dropColumn(['employee_code', 'phone', 'position', 'status', 'timezone', 'theme_preference']);
        });
        Schema::dropIfExists('office_locations');
        Schema::dropIfExists('departments');
        Schema::dropIfExists('roles');
    }
};
