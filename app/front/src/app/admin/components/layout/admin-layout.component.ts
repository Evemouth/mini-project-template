import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../../auth/auth.service';
import { AdminService, Notification } from '../../admin.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatBadgeModule,
    MatTooltipModule,
    TranslateModule
  ],
  template: `
    <mat-sidenav-container class="sidenav-container">
      <!-- Sidebar -->
      <mat-sidenav
        #sidenav
        mode="side"
        opened
        class="sidenav"
        [class.sidenav-collapsed="collapsed()"]
      >
        <div class="sidenav-header">
          <div class="logo-container">
            <mat-icon class="logo-icon" [class.logo-icon-collapsed="collapsed()"]>shopping_bag</mat-icon>
            <span *ngIf="!collapsed()" class="logo-text">PromptPack</span>
          </div>
          <button mat-icon-button (click)="toggleCollapse()" class="toggle-button">
            <mat-icon>{{ collapsed() ? 'menu' : 'menu_open' }}</mat-icon>
          </button>
        </div>
        
        <mat-nav-list class="nav-list">
          <!-- Dashboard -->
          <a
            mat-list-item
            [routerLink]="['/admin/dashboard']"
            routerLinkActive="active-link"
            [routerLinkActiveOptions]="{ exact: true }"
            class="nav-item"
          >
            <mat-icon matListIcon>dashboard</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.dashboard' | translate }}</span>
          </a>
          
          <!-- Packs -->
          <a
            mat-list-item
            [routerLink]="['/admin/packs']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>inventory_2</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.packs' | translate }}</span>
          </a>
          
          <!-- Orders -->
          <a
            mat-list-item
            [routerLink]="['/admin/orders']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>shopping_cart</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.orders' | translate }}</span>
            <span *ngIf="pendingOrdersCount() > 0" class="badge">{{ pendingOrdersCount() }}</span>
          </a>
          
          <!-- Reviews -->
          <a
            mat-list-item
            [routerLink]="['/admin/reviews']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>star_rate</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.reviews' | translate }}</span>
            <span *ngIf="pendingReviewsCount() > 0" class="badge">{{ pendingReviewsCount() }}</span>
          </a>
          
          <!-- Users -->
          <a
            mat-list-item
            [routerLink]="['/admin/users']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>group</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.users' | translate }}</span>
          </a>
          
          <!-- Notifications -->
          <a
            mat-list-item
            [routerLink]="['/admin/notifications']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>notifications</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.notifications' | translate }}</span>
            <span *ngIf="unreadNotificationsCount() > 0" class="badge">{{ unreadNotificationsCount() }}</span>
          </a>
          
          <!-- Analytics -->
          <a
            mat-list-item
            [routerLink]="['/admin/analytics']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>analytics</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.analytics' | translate }}</span>
          </a>
          
          <!-- Settings -->
          <a
            mat-list-item
            [routerLink]="['/admin/settings']"
            routerLinkActive="active-link"
            class="nav-item"
          >
            <mat-icon matListIcon>settings</mat-icon>
            <span matLine *ngIf="!collapsed()">{{ 'admin.settings' | translate }}</span>
          </a>
        </mat-nav-list>
        
        <div class="sidenav-footer">
          <div class="user-info" *ngIf="!collapsed()">
            <mat-icon>account_circle</mat-icon>
            <span>{{ adminEmail() }}</span>
          </div>
          <button
            mat-icon-button
            (click)="logout()"
          >
            <mat-icon>logout</mat-icon>
          </button>
        </div>
      </mat-sidenav>
      
      <!-- Main Content -->
      <mat-sidenav-content class="main-content">
        <mat-toolbar color="primary" class="toolbar">
          <button mat-icon-button (click)="sidenav.toggle()" class="mobile-menu-button">
            <mat-icon>menu</mat-icon>
          </button>
          
          <span class="toolbar-title">{{ currentPageTitle() | translate }}</span>
          
          <span class="spacer"></span>
          
          <!-- Language Selector -->
          <button mat-button [matMenuTriggerFor]="languageMenu">
            <mat-icon>language</mat-icon>
            <span>{{ currentLang() }}</span>
          </button>
          <mat-menu #languageMenu="matMenu">
            <button mat-menu-item (click)="changeLanguage('fr')">Français</button>
            <button mat-menu-item (click)="changeLanguage('en')">English</button>
          </mat-menu>
          
          <!-- User Menu -->
          <button mat-button [matMenuTriggerFor]="userMenu">
            <mat-icon>account_circle</mat-icon>
          </button>
          <mat-menu #userMenu="matMenu">
            <button mat-menu-item (click)="logout()">
              <mat-icon>logout</mat-icon>
              <span>{{ 'admin.logout' | translate }}</span>
            </button>
          </mat-menu>
        </mat-toolbar>
        
        <div class="content-wrapper">
          <router-outlet></router-outlet>
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container {
      height: 100vh;
      background-color: #f5f7fa;
    }
    
    .sidenav {
      width: 280px;
      background: linear-gradient(180deg, #2c3e50 0%, #34495e 100%);
      color: white;
      transition: all 0.3s ease;
      box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
    }
    
    .sidenav.sidenav-collapsed {
      width: 80px;
    }
    
    .sidenav-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .logo-container {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    
    .logo-icon {
      font-size: 32px;
      color: #3498db;
      transition: all 0.3s ease;
    }
    
    .logo-icon.logo-icon-collapsed {
      font-size: 28px;
    }
    
    .logo-text {
      font-size: 18px;
      font-weight: 600;
      color: white;
    }
    
    .toggle-button {
      color: white;
    }
    
    .nav-list {
      padding: 10px 0;
    }
    
    .nav-item {
      color: rgba(255, 255, 255, 0.8);
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      position: relative;
    }
    
    .nav-item:hover {
      background: rgba(255, 255, 255, 0.1);
      color: white;
    }
    
    .nav-item.active-link {
      background: rgba(52, 152, 219, 0.2);
      color: #3498db;
      border-left: 4px solid #3498db;
    }
    
    .nav-item mat-icon {
      color: inherit;
      margin-right: 10px;
    }
    
    .badge {
      background: #e74c3c;
      color: white;
      border-radius: 10px;
      padding: 2px 8px;
      font-size: 11px;
      font-weight: bold;
      margin-left: auto;
      margin-right: 10px;
    }
    
    .sidenav-footer {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 15px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    
    .user-info {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
    }
    
    .main-content {
      background: #f5f7fa;
    }
    
    .toolbar {
      background: linear-gradient(90deg, #2c3e50 0%, #34495e 100%);
      color: white;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    }
    
    .toolbar-title {
      font-size: 18px;
      font-weight: 500;
      margin-left: 20px;
    }
    
    .spacer {
      flex: 1;
    }
    
    .content-wrapper {
      padding: 20px;
      height: calc(100vh - 64px);
      overflow-y: auto;
    }
    
    .mobile-menu-button {
      display: none;
      color: white;
    }
    
    @media (max-width: 768px) {
      .sidenav {
        position: fixed;
        z-index: 1000;
        transform: translateX(-100%);
      }
      
      .sidenav[opened] {
        transform: translateX(0);
      }
      
      .mobile-menu-button {
        display: flex;
      }
      
      .sidenav-header .toggle-button {
        display: none;
      }
    }
    
    mat-toolbar {
      color: white;
    }
    
    mat-icon {
      vertical-align: middle;
    }
    
    button[mat-button], button[mat-icon-button] {
      color: white;
    }
    
    mat-menu {
      min-width: 150px;
    }
  `]
})
export class AdminLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly adminService = inject(AdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly translate = inject(TranslateService);
  
  collapsed = signal(false);
  adminEmail = signal('');
  unreadNotificationsCount = signal(0);
  pendingOrdersCount = signal(0);
  pendingReviewsCount = signal(0);
  currentLang = signal('fr');
  currentPageTitle = signal('admin.dashboard');
  
  ngOnInit(): void {
    // Get admin info
    const email = this.authService.email();
    if (email) {
      this.adminEmail.set(email);
    }
    
    // Get current language
    this.currentLang.set(this.translate.currentLang || 'fr');
    
    // Update page title based on route
    this.router.events.subscribe(() => {
      const route = this.route.firstChild;
      if (route) {
        const title = route.snapshot.data['title'] || 'admin.dashboard';
        this.currentPageTitle.set(title);
      }
    });
    
    // Load counts
    this.loadCounts();
  }
  
  toggleCollapse(): void {
    this.collapsed.update(v => !v);
  }
  
  changeLanguage(lang: string): void {
    this.translate.use(lang);
    this.currentLang.set(lang);
  }
  
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
  
  private loadCounts(): void {
    // Load pending orders count
    this.adminService.adminOrders().subscribe(orders => {
      const pending = orders.filter(o => o.status === 'PENDING').length;
      this.pendingOrdersCount.set(pending);
    });
    
    // Load pending reviews count
    this.adminService.getPendingReviews().subscribe(reviews => {
      this.pendingReviewsCount.set(reviews.length);
    });
    
    // Load unread notifications count
    this.adminService.getAdminNotifications().subscribe(notifications => {
      const unread = notifications.filter(n => !n.isRead).length;
      this.unreadNotificationsCount.set(unread);
    });
  }
}
