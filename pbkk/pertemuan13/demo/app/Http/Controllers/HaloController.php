<?php

namespace App\Http\Controllers;

class HaloController extends Controller
{
    public function index()
    {
        return view('halo', [
            'nama' => 'Ageng Prayogo',
            'nrp' => '5025241225',
        ]);
    }
}
