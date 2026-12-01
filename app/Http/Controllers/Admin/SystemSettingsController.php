<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSystemSettingsRequest;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SystemSettingsController extends Controller
{
    public function index(): Response
    {
        $settings = SystemSetting::pluck('value', 'key');

        // Ensure defaults if missing
        $defaults = [
            'company_name' => 'Natanem Engineering',
            'company_email' => 'info@natanem.com',
            'company_phone' => '+251 11 XXX XXXX',
            'company_address' => 'Addis Ababa, Ethiopia',
            'timezone' => 'Africa/Addis_Ababa',
            'date_format' => 'Y-m-d',
            'currency' => 'ETB',
            'items_per_page' => '15',
        ];

        foreach ($defaults as $key => $val) {
            if (! isset($settings[$key])) {
                $settings[$key] = $val;
            }
        }

        return Inertia::render('Admin/SystemSettings/Index', compact('settings'));
    }

    public function update(UpdateSystemSettingsRequest $request): RedirectResponse
    {
        $data = $request->validated();

        foreach ($data as $key => $value) {
            SystemSetting::updateOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }

        return redirect()->route('admin.system-settings.index')->with('success', 'System configuration matrix successfully updated. New operational parameters are now active across all modules.');
    }
}
