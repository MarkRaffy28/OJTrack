<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EmailActionLinkMail extends Mailable {
  use Queueable, SerializesModels;

  public function __construct(
    public string $name,
    public string $title,
    public string $description,
    public string $actionLabel,
    public string $actionUrl,
  ) {
  }

  public function envelope(): Envelope {
    return new Envelope(
      subject: $this->title . ' - ' . config('app.name'),
    );
  }

  public function content(): Content {
    return new Content(
      view: 'emails.auth.action-link',
    );
  }

  public function attachments(): array {
    return [];
  }
}
