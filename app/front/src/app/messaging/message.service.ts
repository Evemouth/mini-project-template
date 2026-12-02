import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface MessageView {
  id: number;
  senderEmail: string;
  recipientEmail: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

/** Conversation : autre participant en id public + nom affiché (jamais d'email) */
export interface ConversationView {
  otherUserId: number;
  otherUserName: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
  blocked: boolean;
}

/** Message d'un fil : jamais d'email */
export interface MessageThreadView {
  id: number;
  senderId: number;
  senderName: string;
  fromMe: boolean;
  content: string;
  isRead: boolean;
  createdAt: string;
}

const API = 'http://localhost:8080/api/messages';

@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly http = inject(HttpClient);

  send(recipientEmail: string, content: string): Observable<MessageView> {
    return this.http.post<MessageView>(`${API}`, { recipientEmail, content });
  }

  getInbox(): Observable<MessageView[]> {
    return this.http.get<MessageView[]>(`${API}/inbox`);
  }

  getSent(): Observable<MessageView[]> {
    return this.http.get<MessageView[]>(`${API}/sent`);
  }

  markAsRead(id: number): Observable<MessageView> {
    return this.http.put<MessageView>(`${API}/${id}/read`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/${id}`);
  }

  getUnreadCount(): Observable<number> {
    return this.http.get<number>(`${API}/unread/count`);
  }

  hasUnread(): Observable<boolean> {
    return this.http.get<boolean>(`${API}/unread/has`);
  }

  // ---------- conversations (identifiants publics uniquement) ----------

  /** pastille de non lus partagée (navbar + page messages) */
  readonly unread = signal(0);

  refreshUnread(): void {
    this.getUnreadCount().subscribe({
      next: (n) => this.unread.set(n),
      error: () => {}
    });
  }

  conversations(): Observable<ConversationView[]> {
    return this.http.get<ConversationView[]>(`${API}/conversations`);
  }

  thread(userId: number): Observable<MessageThreadView[]> {
    return this.http.get<MessageThreadView[]>(`${API}/conversations/${userId}`);
  }

  /** Envoi par identifiant public : { recipientUserId, content } */
  sendToUser(userId: number, content: string): Observable<MessageView> {
    return this.http.post<MessageView>(`${API}`, { recipientUserId: userId, content });
  }

  block(userId: number): Observable<void> {
    return this.http.post<void>(`${API}/block/${userId}`, {});
  }

  unblock(userId: number): Observable<void> {
    return this.http.delete<void>(`${API}/block/${userId}`);
  }
}
