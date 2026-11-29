import { Injectable, inject } from '@angular/core';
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
}
