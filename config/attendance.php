<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Attendance defaults
|--------------------------------------------------------------------------
| Used until an administrator saves their own values under Attendance Settings.
*/
return [
    'defaults' => [
        'shift_start_time' => '08:30',
        'shift_end_time' => '17:30',
        // Minutes someone may arrive late, or leave early, without it counting.
        'grace_period_minutes' => '0',
    ],
];
