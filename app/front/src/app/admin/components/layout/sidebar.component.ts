import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../auth/auth.service';
import { AdminService } from '../../admin.service';

/**
 * Sidebar de l'interface admin - Refactorisée
 * 
 * - Logo SVG 36px + "PromptPack" en gras + "Admin" en petit
 * - Sections : Général (Dashboard, Utilisateurs), Boutique (Packs, Commandes, Avis)
 * - Réductible à 76px avec icônes seules
 * - Compteurs (badges) alignés à droite
 * - Carte utilisateur en bas sur fond translucide
 * - Responsive : tiroir sous 900px
 * - État sauvegardé dans localStorage
 */
@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    TranslateModule
  ],
  template: `
    <aside class="admin-sidebar" [class.collapsed]="collapsed()" [class.mobile-open]="mobileOpen()">
      <!-- En-tête avec logo et bouton réduire -->
      <div class="sidebar-header">
        <div class="header-content">
          <!-- Logo SVG 36px -->
          <svg class="logo-icon" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="100%" stop-color="#06b6d4"/>
              </linearGradient>
            </defs>
            <path d="M12 16L24 8L36 16V32L24 40L12 32V16Z" fill="url(#logoGrad)" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
            <path d="M24 8L24 40" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
            <path d="M12 16L36 16" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
            <path d="M12 32L36 32" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
          </svg>
          
          @if (!collapsed()) {
            <div class="logo-text">
              <span class="logo-title">PromptPack</span>
              <span class="logo-subtitle">Admin</span>
            </div>
          }
        </div>
        
        <!-- Bouton réduire/agrandir -->
        <button 
          class="toggle-btn" 
          (click)="toggleCollapse()"
          [attr.aria-label]="collapsed() ? ('admin.nav.expand_sidebar' | translate) : ('admin.nav.collapse_sidebar' | translate)"
          aria-pressed="collapsed()"
        >
          @if (collapsed()) {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          } @else {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="11 17 6 12 11 7"/>
              <polyline points="18 17 13 12 18 7"/>
            </svg>
          }
        </button>
      </div>
      
      <!-- Navigation -->
      <nav class="sidebar-nav">
        <!-- Section : Général -->
        <div class="nav-section">
          <span class="section-title">{{ 'admin.nav.general' | translate }}</span>
          <a
            class="nav-item"
            [routerLink]="['/admin/dashboard']"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="3" y="14" width="7" height="7" rx="1"/>
              <rect x="14" y="14" width="7" height="7" rx="1"/>
            </svg>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'admin.nav.dashboard' | translate }}</span>
            }
            @if (collapsed()) {
              <span class="nav-tooltip">{{ 'admin.nav.dashboard' | translate }}</span>
            }
          </a>
          
          <a
            class="nav-item"
            [routerLink]="['/admin/users']"
            routerLinkActive="active"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'admin.nav.users' | translate }}</span>
              @if (pendingUsersCount() > 0) {
                <span class="badge">{{ pendingUsersCount() }}</span>
              } @else {
                <span class="badge dot"></span>
              }
            } @else {
              @if (pendingUsersCount() > 0) {
                <span class="badge dot notification"></span>
              }
              <span class="nav-tooltip">{{ 'admin.nav.users' | translate }}</span>
            }
          </a>
        </div>
        
        <!-- Section : Boutique -->
        <div class="nav-section">
          <span class="section-title">{{ 'admin.nav.shop' | translate }}</span>
          <a
            class="nav-item"
            [routerLink]="['/admin/packs']"
            routerLinkActive="active"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
              <line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'admin.nav.packs' | translate }}</span>
            }
            @if (collapsed()) {
              <span class="nav-tooltip">{{ 'admin.nav.packs' | translate }}</span>
            }
          </a>
          
          <a
            class="nav-item"
            [routerLink]="['/admin/orders']"
            routerLinkActive="active"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'admin.nav.orders' | translate }}</span>
              @if (pendingOrdersCount() > 0) {
                <span class="badge">{{ pendingOrdersCount() }}</span>
              } @else {
                <span class="badge dot"></span>
              }
            } @else {
              @if (pendingOrdersCount() > 0) {
                <span class="badge dot notification"></span>
              }
              <span class="nav-tooltip">{{ 'admin.nav.orders' | translate }}</span>
            }
          </a>
          
          <a
            class="nav-item"
            [routerLink]="['/admin/reviews']"
            routerLinkActive="active"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'admin.nav.reviews' | translate }}</span>
              @if (pendingReviewsCount() > 0) {
                <span class="badge">{{ pendingReviewsCount() }}</span>
              } @else {
                <span class="badge dot"></span>
              }
            } @else {
              @if (pendingReviewsCount() > 0) {
                <span class="badge dot notification"></span>
              }
              <span class="nav-tooltip">{{ 'admin.nav.reviews' | translate }}</span>
            }
          </a>
        </div>
        
        <!-- Retour à la boutique -->
        <div class="nav-section bottom-section">
          <a
            class="nav-item nav-item-back"
            [routerLink]="['/']"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            @if (!collapsed()) {
              <span class="nav-label">{{ 'admin.nav.back_to_store' | translate }}</span>
            }
            @if (collapsed()) {
              <span class="nav-tooltip">{{ 'admin.nav.back_to_store' | translate }}</span>
            }
          </a>
        </div>
      </nav>
      
      <!-- Footer de la sidebar -->
      <div class="sidebar-footer">
        <div class="user-card">
          <div class="avatar">
            <span class="avatar-text">{{ adminInitial() }}</span>
          </div>
          @if (!collapsed()) {
            <div class="user-details">
              <span class="user-name" [title]="adminEmail()">{{ adminEmail() }}</span>
              <span class="user-role">{{ 'admin.role' | translate }}</span>
            </div>
          }
        </div>
      </div>
    </aside>
    
    <!-- Bouton burger pour mobile -->
    @if (isMobile() && !collapsed()) {
      <button 
        class="mobile-overlay" 
        (click)="closeMobile()"
        aria-label="Fermer la sidebar"
      ></button>
    }
  `,
  styles: [`
    /* ============================================
     * Sidebar - Conteneur principal
     * ============================================ */
    .admin-sidebar {
      position: fixed;
      left: 0;
      top: 0;
      bottom: 0;
      width: 260px;
      background: linear-gradient(180deg, #1e1b4b 0%, #0f172a 100%);
      color: var(--admin-text-inverse);
      display: flex;
      flex-direction: column;
      z-index: var(--z-fixed);
      transition: width 250ms ease, transform 250ms ease;
      overflow: hidden;
      box-sizing: border-box;
    }
    
    .admin-sidebar.collapsed {
      width: 76px;
    }
    
    /* ============================================
     * En-tête
     * ============================================ */
    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px;
      min-height: 64px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    
    .header-content {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
      overflow: hidden;
    }
    
    .logo-icon {
      width: 36px;
      height: 36px;
      flex-shrink: 0;
    }
    
    .logo-text {
      display: flex;
      flex-direction: column;
    }
    
    .logo-title {
      font-size: var(--admin-font-size-md);
      font-weight: var(--admin-font-weight-bold);
      color: var(--admin-text-inverse);
      white-space: nowrap;
      line-height: 1.2;
    }
    
    .logo-subtitle {
      font-size: var(--admin-font-size-xs);
      color: rgba(255, 255, 255, 0.6);
      white-space: nowrap;
      line-height: 1.1;
    }
    
    .toggle-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.15);
      color: var(--admin-text-inverse);
      cursor: pointer;
      transition: background 200ms ease, transform 200ms ease;
      flex-shrink: 0;
    }
    
    .toggle-btn:hover {
      background: rgba(255, 255, 255, 0.25);
    }
    
    .toggle-btn:focus-visible {
      outline: 2px solid var(--admin-accent);
      outline-offset: 2px;
    }
    
    .toggle-btn svg {
      width: 20px;
      height: 20px;
      stroke: currentColor;
    }
    
    /* ============================================
     * Navigation
     * ============================================ */
    .sidebar-nav {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 12px 0;
      overflow-y: auto;
      overflow-x: hidden;
    }
    
    .nav-section {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 0 6px;
    }
    
    .nav-section.bottom-section {
      margin-top: auto;
    }
    
    .section-title {
      font-size: 10px;
      font-weight: var(--admin-font-weight-semibold);
      color: rgba(255, 255, 255, 0.45);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 8px 14px;
      white-space: nowrap;
      opacity: 1;
    }
    
    .admin-sidebar.collapsed .section-title {
      display: none;
    }
    
    .nav-item {
      display: flex;
      align-items: center;
      position: relative;
      height: 44px;
      padding: 0 14px;
      border-radius: 12px;
      color: rgba(255, 255, 255, 0.7);
      text-decoration: none;
      transition: background 200ms ease, color 200ms ease;
      overflow: hidden;
    }
    
    .nav-item:hover {
      background: rgba(255, 255, 255, 0.1);
      color: var(--admin-text-inverse);
    }
    
    .nav-item.active {
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%);
      color: var(--admin-text-inverse);
      border-left: 3px solid var(--admin-accent);
    }
    
    .nav-item svg {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      stroke: currentColor;
    }
    
    .nav-label {
      margin-left: 12px;
      font-size: var(--admin-font-size-sm);
      font-weight: var(--admin-font-weight-medium);
      white-space: nowrap;
    }
    
    .nav-tooltip {
      position: absolute;
      left: 100%;
      top: 50%;
      transform: translateY(-50%);
      margin-left: 12px;
      padding: 8px 12px;
      background: var(--admin-text-inverse);
      color: var(--admin-surface);
      font-size: var(--admin-font-size-xs);
      font-weight: var(--admin-font-weight-medium);
      border-radius: 8px;
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transition: opacity 200ms ease;
      z-index: var(--z-tooltip);
      box-shadow: var(--admin-shadow-lg);
    }
    
    .nav-item:hover .nav-tooltip {
      opacity: 1;
    }
    
    /* Badges */
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      font-size: 10px;
      font-weight: var(--admin-font-weight-semibold);
      border-radius: 999px;
      background: var(--admin-accent);
      color: var(--admin-text-inverse);
      margin-left: auto;
    }
    
    .badge.dot {
      width: 8px;
      height: 8px;
      min-width: 8px;
      padding: 0;
      background: transparent;
      border: 2px solid var(--admin-accent);
    }
    
    .badge.dot.notification {
      background: var(--admin-accent);
      border-color: var(--admin-accent);
    }
    
    .nav-item-back {
      color: rgba(255, 255, 255, 0.55);
    }
    
    .nav-item-back:hover {
      background: rgba(255, 255, 255, 0.08);
      color: rgba(255, 255, 255, 0.85);
    }
    
    .nav-item-back.active {
      border-left-color: transparent;
    }
    
    /* ============================================
     * Footer de la sidebar
     * ============================================ */
    .sidebar-footer {
      padding: 12px 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      margin-top: auto;
    }
    
    .user-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 14px;
      border-radius: 12px;
      background: rgba(30, 25, 75, 0.6);
    }
    
    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--admin-accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .avatar-text {
      font-size: var(--admin-font-size-sm);
      font-weight: var(--admin-font-weight-bold);
      color: var(--admin-text-inverse);
    }
    
    .user-details {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }
    
    .user-name {
      font-size: var(--admin-font-size-sm);
      font-weight: var(--admin-font-weight-semibold);
      color: var(--admin-text-inverse);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .user-role {
      font-size: var(--admin-font-size-xs);
      color: rgba(255, 255, 255, 0.6);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    /* Masqué en mode réduit */
    .admin-sidebar.collapsed .nav-label,
    .admin-sidebar.collapsed .section-title,
    .admin-sidebar.collapsed .user-details,
    .admin-sidebar.collapsed .badge:not(.dot) {
      display: none;
    }
    
    /* En mode réduit, centrer l'icône */
    .admin-sidebar.collapsed .nav-item {
      justify-content: center;
    }
    
    .admin-sidebar.collapsed .nav-item svg {
      margin-right: 0;
    }
    
    /* ============================================
     * Mobile
     * ============================================ */
    @media (max-width: 900px) {
      .admin-sidebar {
        transform: translateX(-100%);
        width: 260px;
      }
      
      .admin-sidebar.mobile-open {
        transform: translateX(0);
      }
      
      .admin-sidebar.collapsed.mobile-open {
        width: 260px;
      }
    }
    
    /* Overlay pour fermer sur mobile */
    .mobile-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: calc(var(--z-fixed) - 1);
      pointer-events: none;
      opacity: 0;
      transition: opacity 250ms ease;
    }
    
    .admin-sidebar.mobile-open ~ .mobile-overlay {
      opacity: 1;
      pointer-events: all;
    }
    
    /* Scrollbar personnalisée */
    .sidebar-nav::-webkit-scrollbar {
      width: 4px;
    }
    
    .sidebar-nav::-webkit-scrollbar-track {
      background: transparent;
    }
    
    .sidebar-nav::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.2);
      border-radius: 2px;
    }
    
    .sidebar-nav::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 255, 255, 0.3);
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
  mobileOpen = signal(false);
  adminEmail = signal('');
  pendingOrdersCount = signal(0);
  pendingReviewsCount = signal(0);
  pendingUsersCount = signal(0);
  
  ngOnInit(): void {
    // Charger l'état depuis localStorage
    const savedState = localStorage.getItem('adminSidebarCollapsed');
    if (savedState !== null) {
      this.collapsed.set(JSON.parse(savedState));
    }
    
    const email = this.authService.email();
    if (email) {
      this.adminEmail.set(email);
    }
    this.loadCounts();
  }
  
  toggleCollapse(): void {
    this.collapsed.update(v => !v);
    localStorage.setItem('adminSidebarCollapsed', JSON.stringify(this.collapsed()));
    
    // Fermer le menu mobile s'il est ouvert
    if (this.mobileOpen()) {
      this.mobileOpen.set(false);
    }
  }
  
  openMobile(): void {
    this.mobileOpen.set(true);
  }
  
  closeMobile(): void {
    this.mobileOpen.set(false);
  }
  
  adminInitial(): string {
    return this.adminEmail().charAt(0).toUpperCase();
  }
  
  isMobile(): boolean {
    return window.innerWidth <= 900;
  }
  
  @HostListener('window:resize')
  onResize(): void {
    // Fermer automatiquement si la fenêtre dépasse 900px
    if (window.innerWidth > 900) {
      this.mobileOpen.set(false);
    }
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
