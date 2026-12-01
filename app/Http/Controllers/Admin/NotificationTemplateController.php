<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreNotificationTemplateRequest;
use App\Http\Requests\Admin\UpdateNotificationTemplateRequest;
use App\Models\NotificationTemplate;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class NotificationTemplateController extends Controller
{
    public function index(): InertiaResponse
    {
        $templates = NotificationTemplate::orderBy('type')->orderBy('name')->get();

        return Inertia::render('Admin/NotificationTemplates/Index', compact('templates'));
    }

    public function create(): InertiaResponse
    {
        return Inertia::render('Admin/NotificationTemplates/Create');
    }

    public function store(StoreNotificationTemplateRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        // Convert comma-separated variables to array
        if (! empty($validated['variables'])) {
            $validated['variables'] = array_map('trim', explode(',', $validated['variables']));
        } else {
            $validated['variables'] = [];
        }

        $validated['is_active'] = $request->has('is_active');

        NotificationTemplate::create($validated);

        return redirect()->route('admin.notification-templates.index')
            ->with('success', "Communication template '{$validated['name']}' successfully registered in the messaging matrix.");
    }

    public function edit(NotificationTemplate $notificationTemplate): InertiaResponse
    {
        return Inertia::render('Admin/NotificationTemplates/Edit', compact('notificationTemplate'));
    }

    public function update(UpdateNotificationTemplateRequest $request, NotificationTemplate $notificationTemplate): RedirectResponse
    {
        $validated = $request->validated();

        // Convert comma-separated variables to array
        if (! empty($validated['variables'])) {
            $validated['variables'] = array_map('trim', explode(',', $validated['variables']));
        } else {
            $validated['variables'] = [];
        }

        $validated['is_active'] = $request->has('is_active');

        $notificationTemplate->update($validated);

        return redirect()->route('admin.notification-templates.index')
            ->with('success', "Communication template '{$validated['name']}' successfully updated with new messaging parameters.");
    }

    public function destroy(NotificationTemplate $notificationTemplate): RedirectResponse
    {
        $templateName = $notificationTemplate->name;
        $notificationTemplate->delete();

        return redirect()->route('admin.notification-templates.index')
            ->with('success', "Communication template '{$templateName}' has been expunged from the messaging matrix.");
    }

    public function preview(NotificationTemplate $notificationTemplate): InertiaResponse
    {
        // Generate sample data for preview
        $sampleData = [];
        if (! empty($notificationTemplate->variables)) {
            foreach ($notificationTemplate->variables as $variable) {
                $sampleData[$variable] = '['.strtoupper((string) $variable).'_VALUE]';
            }
        }

        $renderedBody = $notificationTemplate->render($sampleData);

        return Inertia::render('Admin/NotificationTemplates/Preview', compact('notificationTemplate', 'renderedBody', 'sampleData'));
    }
}
