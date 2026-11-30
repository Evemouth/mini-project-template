import { Component, inject, signal, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatChipModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms';
import { AdminService, Notification } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationDialogComponent } from '../shared/confirmation-dialog.component';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatChipModule,
    TranslateModule,
    FormsModule
  ],
  template: `
    <div class="notifications-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">notifications</mat-icon>
          <h1>{{ 'admin.notifications' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" (click)="openCreateDialog()">
            <mat-icon>add</mat-icon>
            <span>{{ 'admin.create' | translate }}</span>
          </button>
          <button mat-raised-button color="accent" (click)="markAllAsRead()">
            <mat-icon>done_all</mat-icon>
            <span>{{ 'admin.mark_all_read' | translate }}</span>
          </button>
        </div>
      </div>
      
      <!-- Loading -->
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <!-- Content -->
      <div *ngIf="!loading()" class="notifications-content">
        
        <!-- Stats -->
        <div class="stats-row">
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">notifications_active</mat-icon>
              <span class="stat-label">{{ 'admin.total' | translate }}</span>
            </div>
            <div class="stat-value">{{ allNotifications().length | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon unread-icon">fiber_new</mat-icon>
              <span class="stat-label">{{ 'admin.unread' | translate }}</span>
            </div>
            <div class="stat-value">{{ unreadNotifications().length | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon info-icon">info</mat-icon>
              <span class="stat-label">{{ 'admin.info' | translate }}</span>
            </div>
            <div class="stat-value">{{ getNotificationsByType('INFO').length | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon warning-icon">warning</mat-icon>
              <span class="stat-label">{{ 'admin.warnings' | translate }}</span>
            </div>
            <div class="stat-value">{{ getNotificationsByType('WARNING').length | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon error-icon">error</mat-icon>
              <span class="stat-label">{{ 'admin.errors' | translate }}</span>
            </div>
            <div class="stat-value">{{ getNotificationsByType('ERROR').length | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon success-icon">check_circle</mat-icon>
              <span class="stat-label">{{ 'admin.success' | translate }}</span>
            </div>
            <div class="stat-value">{{ getNotificationsByType('SUCCESS').length | number:'1.0-0' }}</div>
          </mat-card>
        </div>
        
        <!-- Tabs -->
        <mat-tab-group mat-align-tabs="start" class="tabs">
          <mat-tab label="{{ 'admin.all' | translate }} ({{ allNotifications().length }})">
            <div class="tab-content">
              <div *ngIf="allNotifications().length === 0" class="empty-state">
                <mat-icon>notifications_none</mat-icon>
                <h3>{{ 'admin.no_notifications' | translate }}</h3>
              </div>
              <div *ngIf="allNotifications().length > 0" class="notifications-list">
                <mat-card *ngFor="let notification of allNotifications()" class="notification-card" [class.unread="!notification.isRead">
                  <div class="notification-header">
                    <div class="notification-type" [class.info="notification.type === 'INFO'" 
                          [class.warning="notification.type === 'WARNING'"
                          [class.error="notification.type === 'ERROR'"
                          [class.success="notification.type === 'SUCCESS'">
                      <mat-icon>{{ getIconForType(notification.type) }}</mat-icon>
                      <span>{{ notification.type | translate }}</span>
                    </div>
                    <span class="notification-date">{{ notification.createdAt | date:'medium' }}</span>
                    <button mat-icon-button (click)="markAsRead(notification)" class="mark-read-button" *ngIf="!notification.isRead">
                      <mat-icon>done</mat-icon>
                    </button>
                  </div>
                  <div class="notification-body">
                    <h4>{{ notification.title }}</h4>
                    <p>{{ notification.message }}</p>
                  </div>
                  <div class="notification-footer">
                    <button mat-button color="primary" (click)="viewDetails(notification)">
                      {{ 'admin.view_details' | translate }}
                    </button>
                    <button mat-button color="warn" (click)="confirmDelete(notification)">
                      {{ 'admin.delete' | translate }}
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <mat-tab label="{{ 'admin.unread' | translate }} ({{ unreadNotifications().length }})">
            <div class="tab-content">
              <div *ngIf="unreadNotifications().length === 0" class="empty-state">
                <mat-icon>notifications_none</mat-icon>
                <h3>{{ 'admin.no_unread_notifications' | translate }}</h3>
              </div>
              <div *ngIf="unreadNotifications().length > 0" class="notifications-list">
                <mat-card *ngFor="let notification of unreadNotifications()" class="notification-card unread">
                  <div class="notification-header">
                    <div class="notification-type" [class.info="notification.type === 'INFO'" 
                          [class.warning="notification.type === 'WARNING'"
                          [class.error="notification.type === 'ERROR'"
                          [class.success="notification.type === 'SUCCESS'">
                      <mat-icon>{{ getIconForType(notification.type) }}</mat-icon>
                      <span>{{ notification.type | translate }}</span>
                    </div>
                    <span class="notification-date">{{ notification.createdAt | date:'medium' }}</span>
                    <button mat-icon-button (click)="markAsRead(notification)" class="mark-read-button">
                      <mat-icon>done</mat-icon>
                    </button>
                  </div>
                  <div class="notification-body">
                    <h4>{{ notification.title }}</h4>
                    <p>{{ notification.message }}</p>
                  </div>
                  <div class="notification-footer">
                    <button mat-button color="primary" (click)="viewDetails(notification)">
                      {{ 'admin.view_details' | translate }}
                    </button>
                    <button mat-button color="warn" (click)="confirmDelete(notification)">
                      {{ 'admin.delete' | translate }}
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <mat-tab label="{{ 'admin.info' | translate }} ({{ getNotificationsByType('INFO').length }})">
            <div class="tab-content">
              <div *ngIf="getNotificationsByType('INFO').length === 0" class="empty-state">
                <mat-icon>info</mat-icon>
                <h3>{{ 'admin.no_info_notifications' | translate }}</h3>
              </div>
              <div *ngIf="getNotificationsByType('INFO').length > 0" class="notifications-list">
                <mat-card *ngFor="let notification of getNotificationsByType('INFO')" class="notification-card" [class.unread="!notification.isRead">
                  <div class="notification-header">
                    <div class="notification-type info">
                      <mat-icon>info</mat-icon>
                      <span>{{ notification.type | translate }}</span>
                    </div>
                    <span class="notification-date">{{ notification.createdAt | date:'medium' }}</span>
                    <button mat-icon-button (click)="markAsRead(notification)" class="mark-read-button" *ngIf="!notification.isRead">
                      <mat-icon>done</mat-icon>
                    </button>
                  </div>
                  <div class="notification-body">
                    <h4>{{ notification.title }}</h4>
                    <p>{{ notification.message }}</p>
                  </div>
                  <div class="notification-footer">
                    <button mat-button color="primary" (click)="viewDetails(notification)">
                      {{ 'admin.view_details' | translate }}
                    </button>
                    <button mat-button color="warn" (click)="confirmDelete(notification)">
                      {{ 'admin.delete' | translate }}
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <mat-tab label="{{ 'admin.warnings' | translate }} ({{ getNotificationsByType('WARNING').length }})">
            <div class="tab-content">
              <div *ngIf="getNotificationsByType('WARNING').length === 0" class="empty-state">
                <mat-icon>warning</mat-icon>
                <h3>{{ 'admin.no_warning_notifications' | translate }}</h3>
              </div>
              <div *ngIf="getNotificationsByType('WARNING').length > 0" class="notifications-list">
                <mat-card *ngFor="let notification of getNotificationsByType('WARNING')" class="notification-card" [class.unread="!notification.isRead">
                  <div class="notification-header">
                    <div class="notification-type warning">
                      <mat-icon>warning</mat-icon>
                      <span>{{ notification.type | translate }}</span>
                    </div>
                    <span class="notification-date">{{ notification.createdAt | date:'medium' }}</span>
                    <button mat-icon-button (click)="markAsRead(notification)" class="mark-read-button" *ngIf="!notification.isRead">
                      <mat-icon>done</mat-icon>
                    </button>
                  </div>
                  <div class="notification-body">
                    <h4>{{ notification.title }}</h4>
                    <p>{{ notification.message }}</p>
                  </div>
                  <div class="notification-footer">
                    <button mat-button color="primary" (click)="viewDetails(notification)">
                      {{ 'admin.view_details' | translate }}
                    </button>
                    <button mat-button color="warn" (click)="confirmDelete(notification)">
                      {{ 'admin.delete' | translate }}
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <mat-tab label="{{ 'admin.errors' | translate }} ({{ getNotificationsByType('ERROR').length }})">
            <div class="tab-content">
              <div *ngIf="getNotificationsByType('ERROR').length === 0" class="empty-state">
                <mat-icon>error</mat-icon>
                <h3>{{ 'admin.no_error_notifications' | translate }}</h3>
              </div>
              <div *ngIf="getNotificationsByType('ERROR').length > 0" class="notifications-list">
                <mat-card *ngFor="let notification of getNotificationsByType('ERROR')" class="notification-card" [class.unread="!notification.isRead">
                  <div class="notification-header">
                    <div class="notification-type error">
                      <mat-icon>error</mat-icon>
                      <span>{{ notification.type | translate }}</span>
                    </div>
                    <span class="notification-date">{{ notification.createdAt | date:'medium' }}</span>
                    <button mat-icon-button (click)="markAsRead(notification)" class="mark-read-button" *ngIf="!notification.isRead">
                      <mat-icon>done</mat-icon>
                    </button>
                  </div>
                  <div class="notification-body">
                    <h4>{{ notification.title }}</h4>
                    <p>{{ notification.message }}</p>
                  </div>
                  <div class="notification-footer">
                    <button mat-button color="primary" (click)="viewDetails(notification)">
                      {{ 'admin.view_details' | translate }}
                    </button>
                    <button mat-button color="warn" (click)="confirmDelete(notification)">
                      {{ 'admin.delete' | translate }}
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <mat-tab label="{{ 'admin.success' | translate }} ({{ getNotificationsByType('SUCCESS').length }})">
            <div class="tab-content">
              <div *ngIf="getNotificationsByType('SUCCESS').length === 0" class="empty-state">
                <mat-icon>check_circle</mat-icon>
                <h3>{{ 'admin.no_success_notifications' | translate }}</h3>
              </div>
              <div *ngIf="getNotificationsByType('SUCCESS').length > 0" class="notifications-list">
                <mat-card *ngFor="let notification of getNotificationsByType('SUCCESS')" class="notification-card" [class.unread="!notification.isRead">
                  <div class="notification-header">
                    <div class="notification-type success">
                      <mat-icon>check_circle</mat-icon>
                      <span>{{ notification.type | translate }}</span>
                    </div>
                    <span class="notification-date">{{ notification.createdAt | date:'medium' }}</span>
                    <button mat-icon-button (click)="markAsRead(notification)" class="mark-read-button" *ngIf="!notification.isRead">
                      <mat-icon>done</mat-icon>
                    </button>
                  </div>
                  <div class="notification-body">
                    <h4>{{ notification.title }}</h4>
                    <p>{{ notification.message }}</p>
                  </div>
                  <div class="notification-footer">
                    <button mat-button color="primary" (click)="viewDetails(notification)">
                      {{ 'admin.view_details' | translate }}
                    </button>
                    <button mat-button color="warn" (click)="confirmDelete(notification)">
                      {{ 'admin.delete' | translate }}
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
        </mat-tab-group>
        
      </div>
    </div>
  `,
  styles: [`
    .notifications-container {
      max-width: 100%;
      padding: 0;
    }
    
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 16px;
    }
    
    .page-title {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .title-icon {
      font-size: 32px;
      color: #e74c3c;
    }
    
    .page-title h1 {
      font-size: 24px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .header-actions {
      display: flex;
      gap: 12px;
    }
    
    .header-actions button {
      border-radius: 8px;
    }
    
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    
    .stat-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      padding: 16px;
      text-align: center;
    }
    
    .stat-header {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    
    .stat-icon {
      font-size: 18px;
    }
    
    .unread-icon { color: #3498db; }
    .info-icon { color: #3498db; }
    .warning-icon { color: #f39c12; }
    .error-icon { color: #e74c3c; }
    .success-icon { color: #27ae60; }
    
    .stat-label {
      font-size: 13px;
      color: #7f8c8d;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stat-value {
      font-size: 24px;
      font-weight: 700;
      color: #2c3e50;
    }
    
    .tabs {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .tab-content {
      padding: 20px;
      max-height: 60vh;
      overflow-y: auto;
    }
    
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 20px;
      text-align: center;
      color: #7f8c8d;
    }
    
    .empty-state mat-icon {
      font-size: 64px;
      color: #bdc3c7;
      margin-bottom: 16px;
    }
    
    .empty-state h3 {
      font-size: 16px;
      color: #2c3e50;
      margin: 0;
    }
    
    .notifications-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .notification-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      transition: all 0.2s ease;
    }
    
    .notification-card.unread {
      box-shadow: 0 4px 12px rgba(52, 152, 219, 0.2);
      border-left: 4px solid #3498db;
    }
    
    .notification-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }
    
    .notification-type {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .notification-type.info {
      background: rgba(52, 152, 219, 0.1);
      color: #3498db;
    }
    
    .notification-type.warning {
      background: rgba(243, 156, 18, 0.1);
      color: #f39c12;
    }
    
    .notification-type.error {
      background: rgba(231, 76, 60, 0.1);
      color: #e74c3c;
    }
    
    .notification-type.success {
      background: rgba(39, 174, 96, 0.1);
      color: #27ae60;
    }
    
    .notification-date {
      margin-left: auto;
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .mark-read-button {
      margin-left: 8px;
      color: #7f8c8d;
    }
    
    .mark-read-button:hover {
      color: #3498db;
    }
    
    .notification-body {
      padding: 16px;
    }
    
    .notification-body h4 {
      font-size: 15px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0 0 8px 0;
    }
    
    .notification-body p {
      margin: 0;
      line-height: 1.5;
      color: #2c3e50;
    }
    
    .notification-footer {
      padding: 12px 16px;
      background: #f8f9fa;
      border-radius: 0 0 12px 12px;
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }
    
    .notification-footer button {
      border-radius: 8px;
      font-size: 13px;
    }
    
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
    }
    
    .loading-container mat-spinner {
      margin-bottom: 16px;
    }
    
    .loading-container p {
      color: #7f8c8d;
    }
    
    mat-icon {
      vertical-align: middle;
      font-size: 16px;
    }
    
    mat-tab {
      font-size: 14px;
    }
    
    .mat-tab-body-content {
      padding: 0;
    }
    
    .mat-tab-group {
      background: transparent;
    }
  `]
})
export class NotificationListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  
  notifications = signal<Notification[]>([]);
  loading = signal(true);
  
  ngOnInit(): void {
    this.loadNotifications();
  }
  
  loadNotifications(): void {
    this.loading.set(true);
    
    this.adminService.getAdminNotifications().subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading notifications:', err);
        this.snackBar.open('Failed to load notifications', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
  
  allNotifications(): Notification[] {
    return this.notifications();
  }
  
  unreadNotifications(): Notification[] {
    return this.notifications().filter(n => !n.isRead);
  }
  
  getNotificationsByType(type: 'INFO' | 'WARNING' | 'ERROR' | 'SUCCESS'): Notification[] {
    return this.notifications().filter(n => n.type === type);
  }
  
  getIconForType(type: string): string {
    switch (type) {
      case 'INFO': return 'info';
      case 'WARNING': return 'warning';
      case 'ERROR': return 'error';
      case 'SUCCESS': return 'check_circle';
      default: return 'notifications';
    }
  }
  
  markAsRead(notification: Notification): void {
    this.adminService.markNotificationAsRead(notification.id).subscribe({
      next: () => {
        this.loadNotifications();
        this.snackBar.open('Notification marked as read', 'Close', { duration: 3000 });
      },
      error: (err) => {
        console.error('Error marking notification as read:', err);
        this.snackBar.open('Failed to mark notification as read', 'Close', { duration: 5000 });
      }
    });
  }
  
  markAllAsRead(): void {
    const unread = this.unreadNotifications();
    if (unread.length === 0) {
      this.snackBar.open('No unread notifications', 'Close', { duration: 3000 });
      return;
    }
    
    // In a real implementation, this would mark all as read in one call
    Promise.all(
      unread.map(n => 
        this.adminService.markNotificationAsRead(n.id).toPromise()
      )
    ).then(() => {
      this.loadNotifications();
      this.snackBar.open('All notifications marked as read', 'Close', { duration: 3000 });
    }).catch(err => {
      console.error('Error marking all as read:', err);
      this.snackBar.open('Failed to mark all notifications as read', 'Close', { duration: 5000 });
    });
  }
  
  viewDetails(notification: Notification): void {
    // In a real implementation, this would show notification details
    console.log('Viewing notification details:', notification.id);
    this.snackBar.open(`Viewing notification #${notification.id}`, 'Close', { duration: 3000 });
  }
  
  confirmDelete(notification: Notification): void {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      maxWidth: '90vw',
      data: {
        title: 'Delete Notification',
        message: `Are you sure you want to delete this notification?`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        color: 'warn'
      }
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.deleteNotification(notification);
      }
    });
  }
  
  deleteNotification(notification: Notification): void {
    // In a real implementation, this would call the delete API
    console.log('Deleting notification:', notification.id);
    this.snackBar.open('Notification deleted', 'Close', { duration: 3000 });
    this.loadNotifications();
  }
  
  openCreateDialog(): void {
    // In a real implementation, this would open a dialog to create a new notification
    this.snackBar.open('Create notification dialog would open here', 'Close', { duration: 3000 });
  }
}
