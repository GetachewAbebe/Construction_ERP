<?php

declare(strict_types=1);

namespace App\Mail;

use App\Models\InventoryLoan;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewInventoryLoanRequestMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public InventoryLoan $loan;

    public User $user;

    /**
     * Create a new message instance.
     */
    public function __construct(InventoryLoan $loan, User $user)
    {
        $this->loan = $loan;
        $this->user = $user;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New Inventory Loan Request Mail',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.inventory.new',
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
