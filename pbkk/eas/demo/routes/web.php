<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\FaceController;
use App\Http\Controllers\HrdController;
use App\Http\Controllers\LeaveController;
use App\Http\Controllers\OvertimeController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

// Autentikasi
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
Route::post('/logout', [AuthController::class, 'logout'])->name('logout')->middleware('auth');

Route::middleware('auth')->group(function () {
    // Redirect root ke Presensi Kerja
    Route::get('/', fn () => redirect()->route('attendance.index'));

    // Modul Presensi Harian & OpenStreetMap (Wajib lokasi semua role)
    Route::middleware('perm:attendance.own')->group(function () {
        Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::get('/attendance/location-challenge', [AttendanceController::class, 'locationChallenge'])->name('attendance.location-challenge');
        Route::post('/attendance/clock-in', [AttendanceController::class, 'clockIn'])->name('attendance.clock-in');
        Route::post('/attendance/clock-out', [AttendanceController::class, 'clockOut'])->name('attendance.clock-out');
        Route::post('/attendance/realisasi', [AttendanceController::class, 'updateRealisasi'])->name('attendance.realisasi');

        // Verifikasi Wajah & Registrasi Biometrik (Enrollment khusus HRD/Super Admin)
        Route::get('/face', [FaceController::class, 'index'])->name('face.index');
        Route::get('/face/photo/{user}', [FaceController::class, 'photo'])->name('face.photo');
        Route::post('/face/verify-test', [FaceController::class, 'verifyTest'])->name('face.verify-test');
        Route::post('/face/enroll', [FaceController::class, 'enroll'])
            ->middleware('perm:admin.users')
            ->name('face.enroll');
    });

    // Modul Cuti & Lembur Pribadi
    Route::middleware('perm:leaves.own')->group(function () {
        Route::get('/leaves', [LeaveController::class, 'index'])->name('leaves.index');
        Route::post('/leaves', [LeaveController::class, 'store'])->name('leaves.store');
    });

    Route::middleware('perm:attendance.own')->group(function () {
        Route::get('/overtimes', [OvertimeController::class, 'index'])->name('overtimes.index');
        Route::post('/overtimes', [OvertimeController::class, 'store'])->name('overtimes.store');
        Route::post('/overtimes/{overtime}/clock-in', [OvertimeController::class, 'clockIn'])->name('overtimes.clock-in');
        Route::post('/overtimes/{overtime}/clock-out', [OvertimeController::class, 'clockOut'])->name('overtimes.clock-out');
    });

    // Personalisasi Tema & Profil Akun Saya
    Route::get('/personalization', [ProfileController::class, 'personalization'])->name('personalization.index');
    Route::post('/personalization', [ProfileController::class, 'updatePersonalization'])->name('personalization.update');
    Route::post('/profile', [ProfileController::class, 'updateProfile'])->name('profile.update');

    // Modul HRD / Supervisor
    Route::prefix('hrd')->name('hrd.')->group(function () {
        Route::get('/dashboard', [HrdController::class, 'dashboard'])->middleware('perm:hrd.dashboard')->name('dashboard');
        Route::post('/attendances/{attendance}/status', [HrdController::class, 'updateStatus'])->middleware('perm:hrd.reports')->name('attendance.status');
        Route::get('/export-csv', [HrdController::class, 'exportCsv'])->middleware('perm:hrd.reports')->name('export-csv');

        Route::get('/schedules', [HrdController::class, 'schedules'])->middleware('perm:hrd.schedules')->name('schedules');
        Route::post('/schedules', [HrdController::class, 'storeSchedule'])->middleware('perm:hrd.schedules')->name('schedules.store');
        Route::post('/schedules/{schedule}/activate', [HrdController::class, 'activateSchedule'])->middleware('perm:hrd.schedules')->name('schedules.activate');
        Route::post('/holidays', [HrdController::class, 'storeHoliday'])->middleware('perm:hrd.schedules')->name('holidays.store');
        Route::delete('/holidays/{holiday}', [HrdController::class, 'deleteHoliday'])->middleware('perm:hrd.schedules')->name('holidays.delete');

        Route::get('/leaves', [LeaveController::class, 'manage'])->middleware('perm:hrd.leaves')->name('leaves');
        Route::post('/leaves/{leaveRequest}/review', [LeaveController::class, 'review'])->middleware('perm:hrd.leaves')->name('leaves.review');

        Route::get('/overtimes', [OvertimeController::class, 'manage'])->middleware('perm:hrd.overtimes,hrd.leaves')->name('overtimes');
        Route::post('/overtimes/assign', [OvertimeController::class, 'assign'])->middleware('perm:hrd.overtimes,hrd.leaves')->name('overtimes.assign');
        Route::post('/overtimes/{overtime}/review', [OvertimeController::class, 'review'])->middleware('perm:hrd.overtimes,hrd.leaves')->name('overtimes.review');
    });

    // Modul Admin (Users, Role Dinamis, Lokasi Kantor OpenStreetMap)
    Route::prefix('admin')->name('admin.')->group(function () {
        Route::get('/users', [AdminController::class, 'users'])->middleware('perm:admin.users')->name('users');
        Route::post('/users', [AdminController::class, 'storeUser'])->middleware('perm:admin.users')->name('users.store');
        Route::post('/users/{user}', [AdminController::class, 'updateUser'])->middleware('perm:admin.users')->name('users.update');
        Route::delete('/users/{user}', [AdminController::class, 'destroyUser'])->middleware('perm:admin.users')->name('users.destroy');
        Route::post('/users/{user}/reset-face', [FaceController::class, 'resetUserFace'])->middleware('perm:admin.users')->name('users.reset-face');

        Route::get('/roles', [AdminController::class, 'roles'])->middleware('perm:admin.roles')->name('roles');
        Route::post('/roles', [AdminController::class, 'storeRole'])->middleware('perm:admin.roles')->name('roles.store');
        Route::put('/roles/{role}', [AdminController::class, 'updateRole'])->middleware('perm:admin.roles')->name('roles.update');
        Route::delete('/roles/{role}', [AdminController::class, 'deleteRole'])->middleware('perm:admin.roles')->name('roles.delete');

        Route::get('/locations', [AdminController::class, 'locations'])->middleware('perm:admin.locations')->name('locations');
        Route::post('/locations', [AdminController::class, 'storeLocation'])->middleware('perm:admin.locations')->name('locations.store');
        Route::post('/locations/{location}/toggle', [AdminController::class, 'toggleLocation'])->middleware('perm:admin.locations')->name('locations.toggle');
    });
});
