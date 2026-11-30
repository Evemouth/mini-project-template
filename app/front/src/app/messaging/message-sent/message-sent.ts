import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { MessageService, MessageView } from '../message.service';

@Component({
  selector: 'app-message-sent',
  imports: [CommonModule, DatePipe, TranslateModule],
  templateUrl: './message-sent.html',
  standalone: true
})
export class MessageSent implements OnInit {
  private readonly messageService = inject(MessageService);

  messages = signal<MessageView[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadMessages();
  }

  loadMessages(): void {
    this.loading.set(true);
    this.messageService.getSent().subscribe({
      next: (messages) => {
        this.messages.set(messages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('messaging.sent.load_error');
        this.loading.set(false);
      }
    });
  }

  deleteMessage(messageId: number, event: Event): void {
    event.stopPropagation();
    if (!confirm('messaging.sent.confirm_delete')) return;
    this.messageService.delete(messageId).subscribe({
      next: () => this.loadMessages()
    });
  }
}
