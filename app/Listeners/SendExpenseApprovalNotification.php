<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Events\ExpenseApproved;
use App\Events\ExpenseRejected;
use App\Mail\ExpenseRequestStatusMail;
use App\Models\User;
use App\Notifications\ExpenseStatusNotification;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;

class SendExpenseApprovalNotification
{
    public function handle(ExpenseApproved|ExpenseRejected $event): void
    {
        $expense = $event->expense;

        rescue(function () use ($expense): void {
            if ($expense->user) {
                $expense->user->notify(new ExpenseStatusNotification($expense, 'status_change'));
                Mail::to($expense->user->email)
                    ->send(new ExpenseRequestStatusMail($expense, $expense->user));
            }
        });

        rescue(function () use ($expense): void {
            $financialManagers = User::withAnyRole(['FinancialManager']);
            if ($financialManagers->isNotEmpty()) {
                Notification::send($financialManagers, new ExpenseStatusNotification($expense, 'status_update'));
            }
        });
    }
}
