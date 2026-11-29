import { Component, inject, signal, OnInit, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from '../message.service';
import { AuthService } from '../../auth/auth.service';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-message-composer',
  imports: [CommonModule, FormsModule],
  templateUrl: './message-composer.html',
  standalone: true
})
export class MessageComposer implements OnInit {
  private readonly messageService = inject(MessageService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  recipientEmail = signal('');
  content = signal('');
  loading = signal(false);
  error = signal<string | null>(null);
  success = signal(false);

  ngOnInit(): void {
    // Lire le query param 'to' pour pré-remplir le destinataire
    this.route.queryParams.subscribe(params => {
      if (params['to']) {
        this.recipientEmail.set(params['to']);
      }
    });
  }

  sendMessage(): void {
    const recipient = this.recipientEmail().trim();
    const messageContent = this.content().trim();
    
    if (!recipient || !messageContent) {
      this.error.set('Veuillez remplir tous les champs');
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.success.set(false);

    this.messageService.send(recipient, messageContent).subscribe({
      next: () => {
        this.success.set(true);
        this.content.set('');
        this.loading.set(false);
        setTimeout(() => this.router.navigate(['/messages/inbox']), 2000);
      },
      error: () => {
        this.error.set('Erreur lors de l\'envoi du message');
        this.loading.set(false);
      }
    });
  }
}
