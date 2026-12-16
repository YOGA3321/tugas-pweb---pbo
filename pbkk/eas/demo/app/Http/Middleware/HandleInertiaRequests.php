<?php

namespace App\Http\Middleware;

use App\Models\Role;
use App\Services\FaceRecognitionService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user()?->loadMissing(['role', 'department', 'faceData']);
        $faceService = app(FaceRecognitionService::class);

        return array_merge(parent::share($request), [
            'appName' => config('app.name', 'PresensiKu'),
            'faceDriver' => $faceService->activeDriver(),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'employee_code' => $user->employee_code,
                    'phone' => $user->phone,
                    'position' => $user->position,
                    'timezone' => $user->timezone,
                    'role' => $user->role ? [
                        'id' => $user->role->id,
                        'name' => $user->role->name,
                        'slug' => $user->role->slug,
                        'permissions' => $user->role->permissions ?? [],
                    ] : null,
                    'department' => $user->department?->only('id', 'name', 'code'),
                    'has_face_data' => $faceService->isReadyForActiveDriver($user->faceData),
                    'face_driver_mismatch' => $faceService->hasDriverMismatch($user->faceData),
                    'theme_preference' => $user->theme_preference ?? [
                        'mode' => 'light',
                        'accent' => 'blue',
                        'locale' => 'id',
                    ],
                ] : null,
            ],
            'availablePermissions' => Role::AVAILABLE_PERMISSIONS,
            'flash' => [
                'id' => fn () => ($request->session()->has('success') || $request->session()->has('error'))
                    ? uniqid('flash_', true)
                    : null,
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ]);
    }
}
