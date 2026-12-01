import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AdminService, UserAdminView } from '../../admin.service';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { BadgeComponent } from '../shared/badge.component';
import { AnimatedCounterComponent } from '../shared/animated-counter.component';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    SkeletonLoaderComponent,
    BadgeComponent,
    AnimatedCounterComponent
  ],
  template: `
    <div class="user-detail">
      <!-- En-tête -->
      <div class="user-detail-header">
        <button class="btn btn-secondary" [routerLink]="['/admin/users']">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12,19 5,12 12,5"/>
          </svg>
          <span>{{ 'admin.back' | translate }}</span>
        </button>
        
        <div class="user-detail-title">
          <h1>{{ 'admin.user_details' | translate }}</h1>
          <p class="user-detail-subtitle">{{ user()?.email }}</p>
        </div>
      </div>

      @if (loading()) {
        <app-skeleton-loader type="custom" height="400px" />
      } @else if (error()) {
        <div class="error-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p>{{ error() }}</p>
          <button class="btn btn-primary" (click)="loadUser()">{{ 'admin.retry' | translate }}</button>
        </div>
      } @else {
        <!-- Carte utilisateur -->
        <div class="user-card">
          <div class="user-avatar">
            <div class="avatar-initials">{{ getInitials() }}</div>
          </div>
          
          <div class="user-main-info">
            <h2>{{ user()?.email }}</h2>
            <div class="user-badges">
              @for (role of user()?.roles || []; track role) {
                <app-badge [variant]="role === 'ADMIN' ? 'danger' : 'primary'" [rounded]="true">
                  {{ role }}
                </app-badge>
              }
            </div>
            <div class="user-status" [class.active]="user()?.isActive">
              <span class="status-dot"></span>
              <span>{{ user()?.isActive ? ('admin.active' | translate) : ('admin.inactive' | translate) }}</span>
            </div>
          </div>

          <div class="user-stats">
            <div class="stat-item">
              <div class="stat-label">{{ 'admin.total_orders' | translate }}</div>
              <app-animated-counter [value]="user()?.totalOrders || 0" [duration]="500" class="stat-value" />
            </div>
            <div class="stat-item">
              <div class="stat-label">{{ 'admin.total_spent' | translate }}</div>
              <app-animated-counter [value]="user()?.totalSpent || 0" [duration]="500" class="stat-value" />
              <span class="stat-unit">{{ 'catalog.currency' | translate }}</span>
            </div>
          </div>
        </div>

        <!-- Informations détaillées -->
        <div class="user-info-grid">
          <div class="info-card">
            <h3>{{ 'admin.account_info' | translate }}</h3>
            <div class="info-list">
              <div class="info-item">
                <span class="info-label">{{ 'admin.id' | translate }}</span>
                <span class="info-value">{{ user()?.id }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">{{ 'admin.email' | translate }}</span>
                <span class="info-value">{{ user()?.email }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">{{ 'admin.created_at' | translate }}</span>
                <span class="info-value">{{ formatDate(user()?.createdAt) }}</span>
              </div>
              @if (user()?.lastLoginAt) {
                <div class="info-item">
                  <span class="info-label">{{ 'admin.last_login' | translate }}</span>
                  <span class="info-value">{{ formatDate(user()?.lastLoginAt) }}</span>
                </div>
              }
            </div>
          </div>

          <div class="info-card">
            <h3>{{ 'admin.user_statistics' | translate }}</h3>
            <div class="info-list">
              <div class="info-item">
                <span class="info-label">{{ 'admin.orders' | translate }}</span>
                <span class="info-value">{{ user()?.totalOrders }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">{{ 'admin.total_spent' | translate }}</span>
                <span class="info-value">{{ user()?.totalSpent | number:'1.0-0' }} {{ 'catalog.currency' | translate }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Bouton pour voir les commandes -->
        <div class="user-actions">
          <button class="btn btn-primary" [routerLink]="['orders']">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
            <span>{{ 'admin.view_orders' | translate }}</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .user-detail {
      padding: var(--space-lg);
      max-width: 1200px;
      margin: 0 auto;
    }
    
    .user-detail-header {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
    }
    
    .user-detail-title h1 {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0;
    }
    
    .user-detail-subtitle {
      color: var(--text-secondary);
      margin: var(--space-xs) 0 0;
    }
    
    .user-card {
      display: flex;
      gap: var(--space-lg);
      padding: var(--space-xl);
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
    }
    
    .user-avatar {
      flex-shrink: 0;
    }
    
    .avatar-initials {
      width: 80px;
      height: 80px;
      background: linear-gradient(135deg, var(--accent-500), var(--cyan-500));
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
    }
    
    .user-main-info {
      flex: 1;
      min-width: 300px;
    }
    
    .user-main-info h2 {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-sm);
    }
    
    .user-badges {
      display: flex;
      gap: var(--space-sm);
      flex-wrap: wrap;
      margin-bottom: var(--space-sm);
    }
    
    .user-status {
      display: inline-flex;
      align-items: center;
      gap: var(--space-xs);
      padding: var(--space-xs) var(--space-sm);
      background: var(--bg-tertiary);
      border-radius: var(--radius-full);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }
    
    .user-status.active {
      background: rgba(34, 197, 94, 0.15);
      color: var(--success-500);
    }
    
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
      animation: pulse 2s infinite;
    }
    
    .user-status.active .status-dot {
      background: var(--success-500);
    }
    
    .user-stats {
      display: flex;
      gap: var(--space-lg);
      margin-left: auto;
    }
    
    .stat-item {
      text-align: center;
      padding: var(--space-md);
      background: var(--bg-tertiary);
      border-radius: var(--radius);
    }
    
    .stat-label {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: block;
      margin-bottom: var(--space-xs);
    }
    
    .stat-value {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      display: inline-block;
    }
    
    .stat-unit {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin-left: var(--space-xs);
    }
    
    .user-info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
    }
    
    .info-card {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      padding: var(--space-lg);
    }
    
    .info-card h3 {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-lg);
      padding-bottom: var(--space-md);
      border-bottom: 1px solid var(--border-light);
    }
    
    .info-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }
    
    .info-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      padding: var(--space-md);
      background: var(--bg-tertiary);
      border-radius: var(--radius);
    }
    
    .info-label {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .info-value {
      font-size: var(--font-size-md);
      color: var(--text-primary);
    }
    
    .user-actions {
      padding: var(--space-lg);
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      text-align: center;
    }
    
    .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-xl);
      background: var(--bg-tertiary);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
    }
    
    .error-state svg {
      width: 48px;
      height: 48px;
      color: var(--danger-500);
      margin-bottom: var(--space-md);
    }
    
    .error-state p {
      color: var(--text-secondary);
      margin: 0 0 var(--space-md);
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .user-card {
        flex-direction: column;
        align-items: center;
        text-align: center;
      }
      
      .user-main-info {
        text-align: center;
      }
      
      .user-stats {
        margin-left: 0;
        width: 100%;
        justify-content: center;
      }
      
      .user-info-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class UserDetailComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  
  user = signal<UserAdminView | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  
  userId!: string;

  ngOnInit(): void {
    this.userId = this.route.snapshot.params['id'];
    this.loadUser();
  }

  async loadUser(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    
    const userIdNum = parseInt(this.userId, 10);
    if (isNaN(userIdNum)) {
      this.error.set('Invalid user ID');
      this.loading.set(false);
      return;
    }
    
    try {
      const user = await this.adminService.getUserById(userIdNum).toPromise();
      this.user.set(user || null);
    } catch (err: any) {
      this.error.set('Failed to load user details');
      console.error('Error loading user:', err);
    } finally {
      this.loading.set(false);
    }
  }

  getInitials(): string {
    const email = this.user()?.email || '';
    const parts = email.split(/[.@]/).filter(p => p && p.length > 0);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return email.substring(0, 2).toUpperCase();
  }

  formatDate(dateString: string | null | undefined): string {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('fr-FR', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  }
}
