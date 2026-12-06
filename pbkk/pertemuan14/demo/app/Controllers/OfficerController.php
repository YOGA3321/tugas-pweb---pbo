<?php

namespace App\Controllers;

use App\Models\CheckInModel;
use App\Services\TicketService;

class OfficerController extends BaseController
{
    public function checkin(): string
    {
        $recentCheckIns = (new CheckInModel())->getRecentCheckIns(15);

        return view('officer/checkin', [
            'title'          => 'Gate QR Check-in — TIKETIN Officer',
            'activeMenu'     => 'checkin',
            'recentCheckIns' => $recentCheckIns,
            'scanResult'     => session()->getFlashdata('scanResult'),
        ]);
    }

    public function verify()
    {
        $codeOrToken = (string) $this->request->getPost('code');

        $result = (new TicketService())->validateAndCheckIn(
            $codeOrToken,
            (int) session('user_id'),
            (string) session('role_name')
        );

        return redirect()->to('/officer/checkin')->with('scanResult', $result);
    }
}
