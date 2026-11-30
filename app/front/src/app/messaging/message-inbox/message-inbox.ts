import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { MessageService, MessageView } from '../message.service';
import { Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-message-inbox',
  imports: [CommonModule, DatePipe, TranslateModule],
  templateUrl: './message-inbox.html',
  standalone: true
})
export class MessageInbox implements OnInit {
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  messages = signal<MessageView[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadMessages();
  }

  loadMessages(): void {
    this.loading.set(true);
    this.messageService.getInbox().subscribe({
      next: (messages) => {
        this.messages.set(messages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(this.translate.instant('messaging.error.load_failed'));
        this.loading.set(false);
      }
    });
  }

  markAsRead(message: MessageView): void {
    if (!message.isRead) {
      this.messageService.markAsRead(message.id).subscribe({
        next: () => this.loadMessages()
      });
    }
  }

  deleteMessage(messageId: number, event: Event): void {
    event.stopPropagation();
    if (!confirm(this.translate.instant('messaging.confirm_delete'))) return;
    this.messageService.delete(messageId).subscribe({
      next: () => this.loadMessages()
    });
  }

  replyTo(message: MessageView, event: Event): void {
    event.stopPropagation();
    this.router.navigate(['/messages/compose'], {
      state: { recipientEmail: message.senderEmail }
    });
  }

  getUnreadCount(): number {
    return this.messages().filter(m => !m.isRead).length;
  }
}
