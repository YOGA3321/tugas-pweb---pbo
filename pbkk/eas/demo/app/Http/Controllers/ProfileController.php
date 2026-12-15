<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ProfileController extends Controller
{
    public function personalization()
    {
        return Inertia::render('Profile/Personalization');
    }

    public function updatePersonalization(Request $request)
    {
        $validated = $request->validate([
            'mode' => ['required', 'in:light,dark'],
            'accent' => ['required', 'in:blue,zinc,violet,rose,amber,emerald,teal'],
            'locale' => ['required', 'in:id,en'],
        ]);

        $request->user()->update([
            'theme_preference' => $validated,
        ]);

        return back()->with('success', 'Preferensi tampilan berhasil disimpan.');
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'position' => ['nullable', 'string', 'max:100'],
            'password' => ['nullable', 'string', 'min:6'],
        ]);

        if (! empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);
        AttendanceAuditLog::record($user->id, 'profile.updated', 'Memperbarui profil akun pribadi');

        return back()->with('success', 'Profil akun Anda berhasil diperbarui.');
    }
}
