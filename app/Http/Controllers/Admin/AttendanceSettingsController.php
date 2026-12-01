<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAttendanceSettingsRequest;
use App\Models\AttendanceSetting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceSettingsController extends Controller
{
    public function index(): Response
    {
        $settings = array_merge((array) config('attendance.defaults'), AttendanceSetting::pluck('value', 'key')->all());

        return Inertia::render('Admin/AttendanceSettings/Index', compact('settings'));
    }

    public function update(UpdateAttendanceSettingsRequest $request): RedirectResponse
    {
        $data = $request->validated();

        foreach ($data as $key => $value) {
            AttendanceSetting::updateOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }

        return redirect()->route('admin.attendance-settings.index')->with('success', 'Attendance settings saved. They apply from the next check-in.');
    }
}
