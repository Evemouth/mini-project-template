import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminService, Notification } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TranslateModule
  ],
  template: `
    <div class="notifications-container">
      <div class="page-header">
        <h1>{{ 'admin.notifications' | translate }}</h1>
      </div>
      
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <div *ngIf="!loading()" class="notifications-content">
        <p>Notifications component - work in progress</p>
      </div>
    </div>
  `,
  styles: [`
    .notifications-container { padding: 20px; }
    .page-header h1 { font-size: 24px; color: #2c3e50; }
    .loading-container { display: flex; flex-direction: column; align-items: center; padding: 40px; }
  `]
})
export class NotificationListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  
  notifications = signal<Notification[]>([]);
  loading = signal(true);
  
  ngOnInit(): void {
    this.adminService.getAdminNotifications().subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}
