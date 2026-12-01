<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\NotificationTemplate;
use Illuminate\Foundation\Http\FormRequest;

class UpdateNotificationTemplateRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var NotificationTemplate $notificationTemplate */
        $notificationTemplate = $this->route('notification_template');

        return [
            'key' => 'required|string|max:255|regex:/^[a-z0-9_]+$/|unique:notification_templates,key,'.$notificationTemplate->id,
            'name' => 'required|string|max:255',
            'subject' => 'nullable|string|max:255',
            'body' => 'required|string',
            'type' => 'required|in:email,notification,sms',
            'variables' => 'nullable|string',
            'is_active' => 'boolean',
        ];
    }
}
