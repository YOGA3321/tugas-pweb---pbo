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
        $user = $request->user()->load('faceData');

        return Inertia::render('Face/Index', [
            'faceData' => $user->faceData ? [
                'status' => $user->faceData->status,
                'driver' => $user->faceData->driver,
                'quality_score' => $user->faceData->quality_score,
                'last_scanned_at' => $user->faceData->last_scanned_at?->format('d M Y H:i'),
                'descriptor_length' => count($user->faceData->getDescriptorVector() ?? []),
            ] : null,
            'activeDriver' => $faceService->activeDriver(),
        ]);
    }

    public function enroll(Request $request, FaceRecognitionService $faceService)
    {
        $faceData = $faceService->enroll(
            $request->user(),
            $request->input('face_descriptor'),
            $request->input('face_snapshot'),
            $request->input('quality_score') ? (float) $request->input('quality_score') : null
        );

        AttendanceAuditLog::record($request->user()->id, 'face.enrolled', 'Registrasi data wajah baru (' . $faceData->driver . ')');

        return back()->with('success', 'Data biometrik wajah berhasil didaftarkan dan siap digunakan untuk Clock-In.');
    }

    public function resetUserFace(Request $request, User $user)
    {
        $user->faceData()?->delete();
        AttendanceAuditLog::record($request->user()->id, 'face.reset', "Mereset data wajah milik {$user->name}");

        return back()->with('success', "Data wajah milik {$user->name} telah direset. User wajib mendaftar ulang.");
    }
}
