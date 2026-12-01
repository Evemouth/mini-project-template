import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { LogoComponent } from '../shared/logo.component';
import { AuthService } from '../../../auth/auth.service';
import { AdminService } from '../../admin.service';

/**
 * Sidebar de l'interface admin
 * 
 * - Logo PromptPack
 * - Navigation (Dashboard, Utilisateurs, Packs, Commandes, Avis)
 * - Basculable (réductible en icônes)
 * - Effet glassmorphism
 * - Indicateurs de badges (notifications, commandes en attente, avis non répondus)
 */
@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    TranslateModule,
    LogoComponent
  ],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed()">
      <!-- Logo -->
      <div class="sidebar-header">
        <div class="logo-container">
          <app-logo [size]="collapsed() ? 'icon' : 'full'" />
          @if (!collapsed()) {
            <span class="logo-text">PromptPack Admin</span>
          }
        </div>
        <button class="toggle-btn" (click)="toggleCollapse()" [attr.aria-label]="collapsed() ? ('admin.nav.expand_sidebar' | translate) : ('admin.nav.collapse_sidebar' | translate)">
          @if (collapsed()) {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          } @else {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 17l-5-5 5-5M19 17l-5-5 5-5"/>
            </svg>
          }
        </button>
      </div>
      
      <!-- Navigation -->
      <nav class="sidebar-nav">
        <a
          class="nav-item"
          [routerLink]="['/admin/dashboard']"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7" rx="1"/>
            <rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/>
            <rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
          <span class="nav-label">{{ 'admin.nav.dashboard' | translate }}</span>
          @if (collapsed()) {
            <span class="nav-tooltip">{{ 'admin.nav.dashboard' | translate }}</span>
          }
        </a>
        
        <a
          class="nav-item"
          [routerLink]="['/admin/users']"
          routerLinkActive="active"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <span class="nav-label">{{ 'admin.nav.users' | translate }}</span>
          @if (pendingUsersCount() > 0) {
            <span class="badge">{{ pendingUsersCount() }}</span>
          }
          @if (collapsed()) {
            <span class="nav-tooltip">{{ 'admin.nav.users' | translate }}</span>
          }
        </a>
        
        <a
          class="nav-item"
          [routerLink]="['/admin/packs']"
          routerLinkActive="active"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
            <line x1="12" y1="22.08" x2="12" y2="12"/>
          </svg>
          <span class="nav-label">{{ 'admin.nav.packs' | translate }}</span>
          @if (collapsed()) {
            <span class="nav-tooltip">{{ 'admin.nav.packs' | translate }}</span>
          }
        </a>
        
        <a
          class="nav-item"
          [routerLink]="['/admin/orders']"
          routerLinkActive="active"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
            <line x1="3" y1="6" x2="21" y2="6"/>
            <path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
          <span class="nav-label">{{ 'admin.nav.orders' | translate }}</span>
          @if (pendingOrdersCount() > 0) {
            <span class="badge badge-warning">{{ pendingOrdersCount() }}</span>
          }
          @if (collapsed()) {
            <span class="nav-tooltip">{{ 'admin.nav.orders' | translate }}</span>
          }
        </a>
        
        <a
          class="nav-item"
          [routerLink]="['/admin/reviews']"
          routerLinkActive="active"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
          <span class="nav-label">{{ 'admin.nav.reviews' | translate }}</span>
          @if (pendingReviewsCount() > 0) {
            <span class="badge badge-danger">{{ pendingReviewsCount() }}</span>
          }
          @if (collapsed()) {
            <span class="nav-tooltip">{{ 'admin.nav.reviews' | translate }}</span>
          }
        </a>
        
        <div class="nav-divider"></div>
        
        <a
          class="nav-item nav-item-back"
          [routerLink]="['/']"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          <span class="nav-label">{{ 'admin.nav.back_to_store' | translate }}</span>
          @if (collapsed()) {
            <span class="nav-tooltip">{{ 'admin.nav.back_to_store' | translate }}</span>
          }
        </a>
      </nav>
      
      <!-- Footer de la sidebar -->
      <div class="sidebar-footer">
        <div class="user-info">
          <div class="avatar">
            <span class="avatar-text">{{ adminInitial() }}</span>
          </div>
          @if (!collapsed()) {
            <div class="user-details">
              <span class="user-name">{{ adminEmail() }}</span>
              <span class="user-role">{{ 'admin.role' | translate }}</span>
            </div>
          }
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      position: fixed;
      left: 0;
      top: 0;
      bottom: 0;
      width: 260px;
      max-width: 260px;
      background: var(--surface);
      border-right: 1px solid var(--border-light);
      display: flex;
      flex-direction: column;
      transition: width var(--transition-slow);
      z-index: var(--z-fixed);
      box-shadow: var(--shadow);
      overflow-x: hidden;
      box-sizing: border-box;
    }
    
    .sidebar.collapsed {
      width: var(--sidebar-collapsed);
    }
    
    .logo-container {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }
    
    .logo-text {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: white;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-lg);
      border-bottom: 1px solid var(--border-light);
      background: var(--accent-gradient);
      box-shadow: var(--shadow-sm);
    }
    
    .toggle-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: none;
      border-radius: var(--radius);
      background: rgba(255, 255, 255, 0.2);
      color: white;
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .toggle-btn:hover {
      background: rgba(255, 255, 255, 0.3);
    }
    
    .toggle-btn svg {
      width: 20px;
      height: 20px;
      stroke: currentColor;
    }
    
    .sidebar-nav {
      flex: 1;
      padding: var(--space-lg) 0;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }
    
    .nav-item {
      display: flex;
      align-items: center;
      position: relative;
      padding: var(--space-md) var(--space-lg);
      color: var(--text-secondary);
      text-decoration: none;
      transition: all var(--transition);
      border-left: 3px solid transparent;
    }
    
    .nav-item:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .nav-item.active {
      background: rgba(99, 102, 241, 0.1);
      color: var(--accent-500);
      border-left-color: var(--accent-500);
    }
    
    .nav-item svg {
      width: 22px;
      height: 22px;
      flex-shrink: 0;
      stroke: currentColor;
    }
    
    .nav-label {
      margin-left: var(--space-md);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      white-space: nowrap;
      opacity: 1;
      transition: opacity var(--transition);
    }
    
    .sidebar.collapsed .nav-label {
      display: none;
    }
    
    .nav-tooltip {
      position: absolute;
      left: 100%;
      top: 50%;
      transform: translateY(-50%);
      margin-left: var(--space-sm);
      padding: var(--space-xs) var(--space-sm);
      background: var(--text-primary);
      color: var(--surface);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      border-radius: var(--radius);
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--transition);
      z-index: var(--z-tooltip);
    }
    
    .nav-item:hover .nav-tooltip {
      opacity: 1;
    }
    
    .nav-divider {
      height: 1px;
      background: var(--border-light);
      margin: var(--space-md) var(--space-lg);
    }
    
    .nav-item-back {
      color: var(--text-tertiary);
    }
    
    .nav-item-back:hover {
      color: var(--text-secondary);
      background: transparent;
      border-left-color: transparent;
    }
    
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 var(--space-xs);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      border-radius: var(--radius-full);
      background: var(--danger-light);
      color: var(--danger);
      margin-left: auto;
    }
    
    .badge-warning {
      background: var(--warning-light);
      color: var(--warning);
    }
    
    .sidebar-footer {
      padding: var(--space-lg);
      border-top: 1px solid var(--border-light);
    }
    
    .user-info {
      display: flex;
      align-items: center;
      gap: var(--space-md);
    }
    
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-full);
      background: var(--accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .avatar-text {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: white;
    }
    
    .user-details {
      display: flex;
      flex-direction: column;
    }
    
    .user-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .user-role {
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
    }
    
    .sidebar.collapsed .user-details {
      display: none;
    }
    
    /* Responsive */
    @media (max-width: 1024px) {
      .sidebar:not(.collapsed) {
        width: var(--sidebar-width);
      }
    }
    
    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
        width: var(--sidebar-width);
      }
      
      .sidebar.open {
        transform: translateX(0);
      }
      
      .sidebar-header {
        padding: var(--space-md);
      }
      
      .sidebar-nav {
        padding: var(--space-md) 0;
      }
      
      .nav-item {
        padding: var(--space-sm) var(--space-md);
      }
      
      .badge {
        min-width: 16px;
        height: 16px;
        font-size: 10px;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class SidebarComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly adminService = inject(AdminService);
  private readonly router = inject(Router);
  
  collapsed = signal(false);
  adminEmail = signal('');
  pendingOrdersCount = signal(0);
  pendingReviewsCount = signal(0);
  pendingUsersCount = signal(0);
  
  ngOnInit(): void {
    const email = this.authService.email();
    if (email) {
      this.adminEmail.set(email);
    }
    this.loadCounts();
  }
  
  toggleCollapse(): void {
    this.collapsed.update(v => !v);
  }
  
  adminInitial(): string {
    return this.adminEmail().charAt(0).toUpperCase();
  }
  
  private loadCounts(): void {
    this.adminService.adminOrders().subscribe(orders => {
      const pending = orders.filter(o => o.status === 'PENDING').length;
      this.pendingOrdersCount.set(pending);
    });
    
    this.adminService.getPendingReviews().subscribe(reviews => {
      this.pendingReviewsCount.set(reviews.length);
    });
  }
}
