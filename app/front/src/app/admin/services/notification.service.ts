import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Notification, NotificationPage, NotificationStats } from '../models/notification';

/**
 * Service pour gérer les notifications.
 * Permet de récupérer, marquer comme lues et supprimer les notifications.
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api/notifications';

  /**
   * Récupère toutes les notifications de l'utilisateur
   */
  getAll(page: number = 0, size: number = 20): Observable<NotificationPage> {
    return this.http.get<NotificationPage>(`${this.apiUrl}?page=${page}&size=${size}`);
  }

  /**
   * Récupère les notifications non lues
   */
  getUnread(): Observable<Notification[]> {
    return this.http.get<Notification[]>(`${this.apiUrl}/unread`);
  }

  /**
   * Compte les notifications non lues
   */
  countUnread(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/count-unread`);
  }

  /**
   * Marque une notification comme lue
   */
  markAsRead(notificationId: number): Observable<Notification> {
    return this.http.put<Notification>(`${this.apiUrl}/${notificationId}/read`, {});
  }

  /**
   * Marque toutes les notifications comme lues
   */
  markAllAsRead(): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/mark-all-read`, {});
  }

  /**
   * Supprime une notification
   */
  delete(notificationId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${notificationId}`);
  }

  /**
   * Supprime toutes les notifications
   */
  deleteAll(): Observable<void> {
    return this.http.delete<void>(this.apiUrl);
  }

  /**
   * Supprime les notifications lues
   */
  deleteRead(): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/read`);
  }

  /**
   * Récupère les statistiques des notifications
   */
  getStats(): Observable<NotificationStats> {
    return this.http.get<NotificationStats>(`${this.apiUrl}/stats`);
  }
}
