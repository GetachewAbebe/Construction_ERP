<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\LeaveRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class LeaveRequestStatusNotification extends Notification
{
    use Queueable;

    protected LeaveRequest $leaveRequest;

    protected string $type;

    public function __construct(LeaveRequest $leaveRequest, string $type = 'status_change')
    {
        $this->leaveRequest = $leaveRequest;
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
        $emp = $this->leaveRequest->employee;
        $name = $emp ? $emp->name : 'An employee';

        if ($this->type === 'request') {
            return [
                'type' => 'leave_request',
                'title' => 'New Leave Request',
                'message' => "{$name} has requested leave from {$this->leaveRequest->start_date->format('M d')} to {$this->leaveRequest->end_date->format('M d')}.",
                'leave_id' => $this->leaveRequest->id,
                'url' => route('admin.requests.leave-approvals.index'),
                'icon' => 'bi-calendar-event',
                'color' => 'primary',
                'priority' => $this->leaveRequest->start_date->diffInDays($this->leaveRequest->end_date) > 5 ? 'high' : 'medium',
            ];
        }

        if ($this->type === 'status_update') {
            return [
                'type' => 'leave_status',
                'title' => 'Leave Request '.$this->leaveRequest->status,
                'message' => "{$name}'s leave request has been {$this->leaveRequest->status}.",
                'leave_id' => $this->leaveRequest->id,
                'url' => route('hr.leaves.index'),
                'icon' => $this->leaveRequest->status === 'Approved' ? 'bi-calendar-check' : 'bi-calendar-x',
                'color' => $this->leaveRequest->status === 'Approved' ? 'success' : 'danger',
                'priority' => 'medium',
            ];
        }

        $color = $this->leaveRequest->status === 'Approved' ? 'success' : 'danger';

        return [
            'type' => 'leave_status',
            'title' => "Leave Request {$this->leaveRequest->status}",
            'message' => "Your leave request for {$this->leaveRequest->start_date->format('M d')} has been {$this->leaveRequest->status}.",
            'leave_id' => $this->leaveRequest->id,
            'url' => route('hr.leaves.index'),
            'icon' => $this->leaveRequest->status === 'Approved' ? 'bi-calendar-check' : 'bi-calendar-x',
            'color' => $color,
            'priority' => 'medium',
        ];
    }
}
