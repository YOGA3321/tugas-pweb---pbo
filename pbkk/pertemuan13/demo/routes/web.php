<?php

use App\Http\Controllers\HaloController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/hello', function () {
    return view('hello', [
        'nama' => 'Ageng Prayogo',
        'nrp' => '5025241225',
    ]);
});

Route::get('/halo', [HaloController::class, 'index']);
