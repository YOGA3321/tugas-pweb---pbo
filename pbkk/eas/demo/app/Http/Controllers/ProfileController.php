<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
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
}
