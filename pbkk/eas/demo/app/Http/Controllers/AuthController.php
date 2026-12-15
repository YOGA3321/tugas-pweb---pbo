<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AuthController extends Controller
{
    public function showLogin()
    {
        if (Auth::check()) {
            return redirect()->route('attendance.index');
        }

        return Inertia::render('Auth/Login');
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            return back()->withErrors([
                'email' => 'Email atau kata sandi tidak cocok.',
            ])->onlyInput('email');
        }

        $user = Auth::user()->load('role');
        if ($user->status !== 'active') {
            Auth::logout();
            return back()->withErrors(['email' => 'Akun Anda sedang berstatus nonaktif.']);
        }

        $request->session()->regenerate();
        AttendanceAuditLog::record($user->id, 'auth.login', 'Login sebagai ' . ($user->role?->name ?? 'User'));

        if ($user->hasPermission('hrd.dashboard') && $user->role?->slug !== 'employee') {
            return redirect()->intended(route('hrd.dashboard'));
        }

        return redirect()->intended(route('attendance.index'));
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('success', 'Anda telah keluar dari PresensiKu.');
    }
}
