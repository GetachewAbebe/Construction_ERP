<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\InventoryLoan;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class InventoryLoanStatusNotification extends Notification
{
    use Queueable;

    protected InventoryLoan $loan;

    protected string $type;

    public function __construct(InventoryLoan $loan, string $type = 'status_change')
    {
        $this->loan = $loan;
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
        $emp = $this->loan->employee;
        $itemName = $this->loan->item?->name ?? 'Item';
        $empName = $emp ? $emp->name : 'An employee';

        if ($this->type === 'request') {
            return [
                'type' => 'inventory_request',
                'title' => 'New Item Request',
                'message' => "{$empName} requested {$itemName}.",
                'loan_id' => $this->loan->id,
                'url' => route('admin.requests.items'),
                'icon' => 'bi-box-seam',
                'color' => 'primary',
                'priority' => 'medium',
            ];
        }

        if ($this->type === 'status_update') {
            return [
                'type' => 'inventory_status',
                'title' => 'Inventory Request '.ucfirst($this->loan->status),
                'message' => "{$empName}'s request for {$itemName} has been {$this->loan->status}.",
                'loan_id' => $this->loan->id,
                'url' => route('inventory.loans.index'),
                'icon' => $this->loan->status === 'approved' ? 'bi-patch-check' : 'bi-patch-exclamation',
                'color' => $this->loan->status === 'approved' ? 'success' : 'danger',
                'priority' => 'medium',
            ];
        }

        $color = $this->loan->status === 'approved' ? 'success' : 'danger';

        return [
            'type' => 'inventory_status',
            'title' => 'Inventory Request '.ucfirst($this->loan->status),
            'message' => "Your request for {$itemName} has been {$this->loan->status}.",
            'loan_id' => $this->loan->id,
            'url' => route('inventory.loans.index'),
            'icon' => $this->loan->status === 'approved' ? 'bi-patch-check' : 'bi-patch-exclamation',
            'color' => $color,
            'priority' => 'medium',
        ];
    }
}
