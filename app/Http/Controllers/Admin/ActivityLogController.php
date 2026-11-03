<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Inertia\Inertia;
use Inertia\Response;

class ActivityLogController extends Controller
{
    public function index(): Response
    {
        $logs = ActivityLog::with('user')
            ->latest()
            ->paginate(50);

        return Inertia::render('Admin/ActivityLogs/Index', compact('logs'));
    }

    public function show(ActivityLog $activityLog): Response
    {
        return Inertia::render('Admin/ActivityLogs/Show', ['log' => $activityLog->load('user')]);
    }
}
