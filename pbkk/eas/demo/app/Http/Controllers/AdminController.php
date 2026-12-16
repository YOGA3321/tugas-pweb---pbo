<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\Department;
use App\Models\LeaveType;
use App\Models\OfficeLocation;
use App\Models\Role;
use App\Models\User;
use App\Models\UserLeaveQuota;
use App\Services\FaceRecognitionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AdminController extends Controller
{
    public function users(FaceRecognitionService $faceService)
    {
        $users = User::with(['role', 'department', 'faceData:id,user_id,status,driver,image_path,quality_score,last_scanned_at'])
            ->orderBy('id')
            ->get()
            ->each(function (User $u) use ($faceService) {
                if ($u->faceData) {
                    $u->faceData->setAttribute('photo_url', $faceService->resolvePhotoUrl($u->faceData));
                    $u->faceData->setAttribute('last_scanned_human', $u->faceData->last_scanned_at?->format('d M Y H:i'));
                    $u->faceData->makeHidden(['image_path']);
                }
            });

        return Inertia::render('Admin/Users', [
            'users' => $users,
            'roles' => Role::orderBy('id')->get(),
            'departments' => Department::orderBy('id')->get(),
        ]);
    }

    public function storeUser(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:users,email'],
            'employee_code' => ['required', 'string', 'max:40', 'unique:users,employee_code'],
            'password' => ['required', 'string', 'min:6'],
            'role_id' => ['required', 'exists:roles,id'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'position' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user = User::create([
            ...$validated,
            'password' => Hash::make($validated['password']),
            'status' => 'active',
            'timezone' => 'Asia/Jakarta',
        ]);

        $year = (int) date('Y');
        foreach (LeaveType::all() as $lt) {
            UserLeaveQuota::create([
                'user_id' => $user->id,
                'leave_type_id' => $lt->id,
                'year' => $year,
                'total_quota' => $lt->default_quota,
                'used_days' => 0,
            ]);
        }

        AttendanceAuditLog::record($request->user()->id, 'user.created', "Menambah akun {$user->name} ({$user->email})");

        return back()->with('success', "Akun {$user->name} berhasil dibuat beserta kuota cuti tahun {$year}.");
    }

    public function updateUser(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'email' => ['sometimes', 'required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'employee_code' => ['sometimes', 'required', 'string', 'max:40', Rule::unique('users', 'employee_code')->ignore($user->id)],
            'role_id' => ['required', 'exists:roles,id'],
            'department_id' => ['nullable', 'exists:departments,id'],
            'status' => ['required', 'in:active,inactive'],
            'position' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', 'min:6'],
        ]);

        if ($user->id === $request->user()->id && $validated['status'] !== 'active') {
            return back()->with('error', 'Anda tidak dapat menonaktifkan akun Anda sendiri.');
        }

        if (! empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);
        AttendanceAuditLog::record($request->user()->id, 'user.updated', "Memperbarui profil/role {$user->name}");

        return back()->with('success', "Profil pengguna {$user->name} berhasil diperbarui.");
    }

    public function destroyUser(Request $request, User $user, \App\Services\FaceRecognitionService $faceService)
    {
        $actor = $request->user();

        if ($user->id === $actor->id) {
            return back()->with('error', 'Anda tidak dapat menghapus akun Anda sendiri.');
        }

        if ($user->isSuperAdmin() && ! $actor->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin yang berwenang menghapus akun Super Admin.');
        }

        $deletedName = $user->name;
        $faceService->deleteUserFaceFiles($user, true);
        $user->delete();

        AttendanceAuditLog::record($actor->id, 'user.deleted', "Menghapus akun & file biometrik {$deletedName}");

        return back()->with('success', "Akun pengguna {$deletedName} beserta file wajahnya telah dihapus.");
    }

    public function roles()
    {
        return Inertia::render('Admin/Roles', [
            'roles' => Role::withCount('users')->orderBy('id')->get(),
        ]);
    }

    public function storeRole(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['required', 'array', 'min:1'],
        ]);

        $slug = Str::slug($validated['name']);
        if (Role::where('slug', $slug)->exists()) {
            $slug .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
        }

        Role::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'] ?? null,
            'permissions' => array_values(array_intersect($validated['permissions'], array_keys(Role::AVAILABLE_PERMISSIONS))),
            'is_system' => false,
        ]);

        AttendanceAuditLog::record($request->user()->id, 'role.created', "Membuat role baru: {$validated['name']}");

        return back()->with('success', "Role '{$validated['name']}' berhasil ditambahkan.");
    }

    public function updateRole(Request $request, Role $role)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['required', 'array', 'min:1'],
        ]);

        $perms = $role->slug === 'super-admin'
            ? array_keys(Role::AVAILABLE_PERMISSIONS)
            : array_values(array_intersect($validated['permissions'], array_keys(Role::AVAILABLE_PERMISSIONS)));

        $role->update([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'permissions' => $perms,
        ]);

        AttendanceAuditLog::record($request->user()->id, 'role.updated', "Memperbarui izin role: {$role->name}");

        return back()->with('success', "Role '{$role->name}' berhasil diperbarui.");
    }

    public function deleteRole(Request $request, Role $role)
    {
        if ($role->is_system || $role->users()->exists()) {
            return back()->with('error', 'Role sistem atau role yang masih dipakai pengguna tidak dapat dihapus.');
        }

        $name = $role->name;
        $role->delete();
        AttendanceAuditLog::record($request->user()->id, 'role.deleted', "Menghapus role: {$name}");

        return back()->with('success', "Role '{$name}' dihapus.");
    }

    public function locations()
    {
        return Inertia::render('Admin/Locations', [
            'locations' => OfficeLocation::orderByDesc('is_active')->orderBy('id')->get(),
        ]);
    }

    public function storeLocation(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'address' => ['required', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_meters' => ['required', 'integer', 'min:25', 'max:5000'],
            'allowed_ip_prefix' => ['nullable', 'string', 'max:60'],
        ]);

        OfficeLocation::create([...$validated, 'is_active' => true]);
        AttendanceAuditLog::record($request->user()->id, 'location.created', "Menambah lokasi kantor: {$validated['name']}");

        return back()->with('success', 'Lokasi kantor berhasil ditambahkan ke OpenStreetMap.');
    }

    public function toggleLocation(OfficeLocation $location)
    {
        $location->update(['is_active' => ! $location->is_active]);

        return back()->with('success', "Status lokasi '{$location->name}' diperbarui.");
    }
}
