<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Expense;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ExpenseStatusNotification extends Notification
{
    use Queueable;

    protected Expense $expense;

    protected string $type; // 'request' or 'status_change'

    public function __construct(Expense $expense, string $type = 'status_change')
    {
        $this->expense = $expense;
        $this->type = $type;
    }

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $projectName = $this->expense->project?->name ?? 'General Project';

        if ($this->type === 'request') {
            return [
                'type' => 'expense_request',
                'title' => 'New Expense Request',
                'message' => 'A new expense of ETB '.number_format((float) $this->expense->amount, 2)." for project {$projectName} requires your approval.",
                'expense_id' => $this->expense->id,
                'url' => route('admin.requests.finance'),
                'icon' => 'bi-receipt',
                'color' => 'primary',
                'priority' => (float) $this->expense->amount > 5000 ? 'high' : 'medium',
            ];
        }

        if ($this->type === 'status_update') {
            $name = $this->expense->user?->name ?? 'A user';
            $statusText = strtoupper((string) $this->expense->status);

            return [
                'type' => 'expense_status',
                'title' => "Expense {$statusText}",
                'message' => "{$name}'s expense request of ETB ".number_format((float) $this->expense->amount, 2)." has been {$this->expense->status}.",
                'expense_id' => $this->expense->id,
                'url' => route('finance.expenses.show', $this->expense),
                'icon' => $this->expense->status === 'approved' ? 'bi-check-circle' : 'bi-x-circle',
                'color' => $this->expense->status === 'approved' ? 'success' : 'danger',
                'priority' => 'medium',
            ];
        }

        $badge = $this->expense->status === 'approved' ? 'success' : 'danger';
        $statusText = strtoupper((string) $this->expense->status);

        return [
            'type' => 'expense_status',
            'title' => "Expense {$statusText}",
            'message' => 'Your expense request of ETB '.number_format((float) $this->expense->amount, 2)." has been {$this->expense->status}.",
            'expense_id' => $this->expense->id,
            'url' => route('finance.expenses.show', $this->expense),
            'icon' => $this->expense->status === 'approved' ? 'bi-check-circle' : 'bi-x-circle',
            'color' => $badge,
            'priority' => 'medium',
        ];
    }
}
