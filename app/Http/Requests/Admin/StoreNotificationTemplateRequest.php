<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreNotificationTemplateRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'key' => 'required|string|max:255|unique:notification_templates,key|regex:/^[a-z0-9_]+$/',
            'name' => 'required|string|max:255',
            'subject' => 'nullable|string|max:255',
            'body' => 'required|string',
            'type' => 'required|in:email,notification,sms',
            'variables' => 'nullable|string',
            'is_active' => 'boolean',
        ];
    }
}
