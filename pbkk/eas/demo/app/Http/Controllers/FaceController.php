<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\User;
use App\Services\FaceRecognitionService;
use Illuminate\Http\Request;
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
                'faceData:id,user_id,status,driver,quality_score,last_scanned_at,face_descriptor',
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
                    'face_data' => $u->faceData ? [
                        'status' => $u->faceData->status,
                        'driver' => $u->faceData->driver,
                        'quality_score' => $u->faceData->quality_score,
                        'last_scanned_at' => $u->faceData->last_scanned_at?->format('d M Y H:i'),
                        'descriptor_length' => count($u->faceData->getDescriptorVector() ?? []),
                    ] : null,
                ])
                ->values()
                ->all();

            $requestedUserId = $request->integer('user_id');
            if ($requestedUserId && collect($manageableUsers)->contains('id', $requestedUserId)) {
                $initialTargetUserId = $requestedUserId;
            }
        }

        return Inertia::render('Face/Index', [
            'faceData' => $authUser->faceData ? [
                'status' => $authUser->faceData->status,
                'driver' => $authUser->faceData->driver,
                'quality_score' => $authUser->faceData->quality_score,
                'last_scanned_at' => $authUser->faceData->last_scanned_at?->format('d M Y H:i'),
                'descriptor_length' => count($authUser->faceData->getDescriptorVector() ?? []),
            ] : null,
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
}
