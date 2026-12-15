<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('app:auto-clock-out')->dailyAt('19:01')->timezone('Asia/Jakarta')->withoutOverlapping();
Schedule::command('app:auto-clock-out')->dailyAt('23:59')->timezone('Asia/Jakarta')->withoutOverlapping();
