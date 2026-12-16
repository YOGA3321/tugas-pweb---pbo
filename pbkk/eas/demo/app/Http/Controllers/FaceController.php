<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\User;
use App\Services\FaceRecognitionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class FaceController extends Controller
{
    public function index(Request $request, FaceRecognitionService $faceService)
    {
        $authUser = $request->user()->load(['faceData', 'role']);
        $canEnrollOthers = $authUser->hasPermission('admin.users');

        $manageableUsers = [];
        $initialTargetUserId = $authUser->id;

        if ($canEnrollOthers) {
            $manageableUsers = User::with([
                'role:id,name,slug',
                'department:id,name',
                'faceData:id,user_id,status,driver,image_path,quality_score,last_scanned_at,face_descriptor',
            ])
                ->orderBy('name')
                ->get()
                ->map(fn (User $u) => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                    'employee_code' => $u->employee_code,
                    'position' => $u->position,
                    'role_name' => $u->role?->name,
                    'department_name' => $u->department?->name,
                    'face_data' => $faceService->summarizeForFrontend($u->faceData),
                ])
                ->values()
                ->all();

            $requestedUserId = $request->integer('user_id');
            if ($requestedUserId && collect($manageableUsers)->contains('id', $requestedUserId)) {
                $initialTargetUserId = $requestedUserId;
            }
        }

        return Inertia::render('Face/Index', [
            'faceData' => $faceService->summarizeForFrontend($authUser->faceData),
            'activeDriver' => $faceService->activeDriver(),
            'canEnrollOthers' => $canEnrollOthers,
            'manageableUsers' => $manageableUsers,
            'initialTargetUserId' => $initialTargetUserId,
        ]);
    }

    public function enroll(Request $request, FaceRecognitionService $faceService)
    {
        $actor = $request->user();
        abort_unless(
            $actor->hasPermission('admin.users'),
            403,
            'Hanya Super Admin atau HRD yang berwenang mendaftarkan data biometrik wajah.'
        );

        $validated = $request->validate([
            'target_user_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $targetUser = isset($validated['target_user_id'])
            ? User::with('faceData')->findOrFail($validated['target_user_id'])
            : $actor->load('faceData');

        $faceData = $faceService->enroll(
            $targetUser,
            $request->input('face_descriptor'),
            $request->input('face_snapshot'),
            $request->input('quality_score') ? (float) $request->input('quality_score') : null
        );

        $logDescription = $targetUser->id === $actor->id
            ? "Mendaftarkan data wajah pribadi ({$faceData->driver})"
            : "Mendaftarkan data wajah untuk {$targetUser->name} ({$faceData->driver})";

        AttendanceAuditLog::record($actor->id, 'face.enrolled', $logDescription);

        return back()->with(
            'success',
            "Data biometrik wajah milik {$targetUser->name} berhasil didaftarkan dan siap digunakan untuk Clock-In."
        );
    }

    public function verifyTest(Request $request, FaceRecognitionService $faceService)
    {
        $user = $request->user()->load('faceData');
        $result = $faceService->verifyForUser(
            $user,
            $request->input('face_descriptor'),
            $request->input('face_snapshot'),
            false
        );

        return back()->with(
            'success',
            sprintf(
                'Wajah terverifikasi cocok (%.1f%%, jarak %.3f) dengan biometrik %s.',
                $result['confidence'],
                $result['distance'],
                $user->name
            )
        );
    }

    public function resetUserFace(Request $request, User $user, FaceRecognitionService $faceService)
    {
        $faceService->deleteUserFaceFiles($user);
        $user->faceData()?->delete();
        AttendanceAuditLog::record($request->user()->id, 'face.reset', "Mereset & menghapus foto wajah milik {$user->name}");

        return back()->with('success', "Data dan file foto wajah milik {$user->name} telah dihapus. HRD/Admin perlu mendaftarkan ulang.");
    }

    public function photo(Request $request, User $user)
    {
        $actor = $request->user();
        abort_unless(
            $actor->id === $user->id || $actor->hasPermission('admin.users'),
            403,
            'Anda tidak berwenang mengakses foto biometrik karyawan lain.'
        );

        $faceData = $user->faceData;
        abort_if(
            ! $faceData || ! $faceData->image_path || ! Storage::disk('local')->exists($faceData->image_path),
            404,
            'Foto wajah belum tersimpan di server.'
        );

        $ext = strtolower(pathinfo($faceData->image_path, PATHINFO_EXTENSION));
        $mime = match ($ext) {
            'webp' => 'image/webp',
            'png' => 'image/png',
            default => 'image/jpeg',
        };

        return response(Storage::disk('local')->get($faceData->image_path), 200, [
            'Content-Type' => $mime,
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }
}
