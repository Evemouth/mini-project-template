import { Component, computed, inject, signal, OnInit, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ThemeToggleComponent } from '../shared/theme-toggle.component';
import { AuthService } from '../../../auth/auth.service';
import { PageTitleService } from '../../page-title.service';

/**
 * Topbar de l'interface admin
 * 
 * - Titre de la page
 * - Barre de recherche globale (futur)
 * - Toggle thème clair/sombre
 * - Selecteur de langue (dropdown custom)
 * - Avatar + email admin + déconnexion
 */
@Component({
  selector: 'app-admin-topbar',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    ThemeToggleComponent
  ],
  template: `
    <header class="topbar">
      <!-- Bouton menu mobile -->
      <button 
        class="menu-btn"
        (click)="toggleSidebar.emit()"
        [attr.aria-label]="'admin.nav.toggle_sidebar' | translate"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12h18M3 6h18M3 18h18"/>
        </svg>
      </button>
      
      <!-- Titre de la page -->
      <div class="topbar-title">
        <span>{{ pageTitle() | translate: pageTitleParams() }}</span>
      </div>
      
      <!-- Espaceur -->
      <div class="spacer"></div>
      
      <!-- Actions -->
      <div class="topbar-actions">
        <!-- Recherche globale (à implémenter) -->
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="M21 21l-4.35-4.35"/>
          </svg>
          <span class="search-hint">{{ 'admin.nav.search' | translate }}</span>
          <kbd>Ctrl+K</kbd>
        </div>
        
        <!-- Toggle thème -->
        <app-theme-toggle />
        
        <!-- Selecteur de langue - Dropdown custom -->
        <div class="dropdown" #languageDropdown>
          <button class="lang-btn" (click)="toggleLanguageDropdown()">
            <span>{{ currentLang() }}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6,9 12,15 18,9"/>
            </svg>
          </button>
          @if (showLanguageDropdown()) {
            <div class="dropdown-menu">
              <button class="dropdown-item" (click)="changeLanguage('fr'); hideLanguageDropdown()">Français</button>
              <button class="dropdown-item" (click)="changeLanguage('en'); hideLanguageDropdown()">English</button>
              <button class="dropdown-item" (click)="changeLanguage('ar'); hideLanguageDropdown()">العربية</button>
            </div>
          }
        </div>
        
        <!-- Menu utilisateur - Dropdown custom -->
        <div class="dropdown" #userDropdown>
          <button class="user-btn" (click)="toggleUserDropdown()">
            <div class="user-avatar">
              <span class="avatar-text">{{ adminInitial() }}</span>
            </div>
            <span class="user-email">{{ adminEmail() }}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6,9 12,15 18,9"/>
            </svg>
          </button>
          @if (showUserDropdown()) {
            <div class="dropdown-menu dropdown-menu-right">
              <div class="menu-header">
                <div class="user-avatar">
                  <span class="avatar-text">{{ adminInitial() }}</span>
                </div>
                <div class="user-info">
                  <span class="user-name">{{ adminEmail() }}</span>
                  <span class="user-role">{{ 'admin.role' | translate }}</span>
                </div>
              </div>
              <button class="dropdown-item dropdown-item-danger" (click)="logout(); hideUserDropdown()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16,17 21,12 16,7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                <span>{{ 'admin.logout' | translate }}</span>
              </button>
            </div>
          }
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      position: sticky;
      top: 0;
      height: var(--admin-topbar-height);
      background: var(--admin-surface);
      border-bottom: 1px solid var(--admin-border);
      display: flex;
      align-items: center;
      gap: var(--admin-space-md);
      padding: 0 var(--admin-space-xl);
      z-index: var(--z-fixed);
      box-shadow: var(--admin-shadow-sm);
      width: 100%;
      max-width: 1400px;
      box-sizing: border-box;
    }
    
    .menu-btn {
      display: none;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: none;
      border-radius: var(--radius);
      background: transparent;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .menu-btn:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .menu-btn svg {
      width: 22px;
      height: 22px;
      stroke: currentColor;
    }
    
    .topbar-title {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }
    
    .spacer {
      flex: 1;
    }
    
    .topbar-actions {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }
    
    .search-box {
      display: none;
      align-items: center;
      gap: var(--space-xs);
      padding: var(--space-xs) var(--space-md);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      color: var(--text-tertiary);
      font-size: var(--font-size-sm);
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .search-box:hover {
      border-color: var(--border-medium);
      color: var(--text-secondary);
    }
    
    .search-box svg {
      width: 18px;
      height: 18px;
      stroke: currentColor;
    }
    
    .search-hint {
      display: none;
    }
    
    .search-box kbd {
      display: inline-block;
      padding: 2px 6px;
      background: var(--bg-tertiary);
      border-radius: var(--radius);
      font-size: var(--font-size-xs);
      font-family: monospace;
      color: var(--text-secondary);
    }
    
    .language-selector {
      display: inline-block;
    }
    
    .lang-btn {
      display: flex;
      align-items: center;
      gap: var(--space-xs);
      padding: var(--space-xs) var(--space-sm);
      border: none;
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .lang-btn:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .lang-btn svg {
      width: 16px;
      height: 16px;
      stroke: currentColor;
    }
    
    .user-menu {
      display: inline-block;
    }
    
    .user-btn {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-xs) var(--space-sm);
      border: none;
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .user-btn:hover {
      background: var(--surface-hover);
    }
    
    .user-avatar {
      width: 36px;
      height: 36px;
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
    
    .user-email {
      font-weight: var(--font-weight-medium);
      white-space: nowrap;
    }
    
    .user-btn svg {
      width: 16px;
      height: 16px;
      stroke: currentColor;
    }
    
    /* Dropdown custom */
    .dropdown {
      position: relative;
      display: inline-block;
    }
    
    .dropdown-menu {
      position: absolute;
      top: 100%;
      z-index: var(--z-dropdown);
      min-width: 200px;
      padding: var(--space-xs);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      box-shadow: var(--shadow-lg);
      animation: fadeInDown 0.2s ease-out;
    }
    
    .dropdown-menu-right {
      right: 0;
    }
    
    @keyframes fadeInDown {
      from {
        opacity: 0;
        transform: translateY(-10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    .dropdown-item {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      width: 100%;
      padding: var(--space-sm) var(--space-md);
      border: none;
      background: transparent;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
      text-align: left;
      cursor: pointer;
      border-radius: var(--radius);
      transition: all var(--transition);
    }
    
    .dropdown-item:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .dropdown-item svg {
      width: 18px;
      height: 18px;
      stroke: currentColor;
    }
    
    .dropdown-item-danger:hover {
      background: var(--danger-light);
      color: var(--danger);
    }
    
    .menu-header {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-sm) var(--space-md);
      border-bottom: 1px solid var(--border-light);
      margin-bottom: var(--space-xs);
    }
    
    .menu-header .user-avatar {
      width: 32px;
      height: 32px;
    }
    
    .menu-header .user-info {
      display: flex;
      flex-direction: column;
    }
    
    .menu-header .user-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }
    
    .menu-header .user-role {
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .topbar {
        padding: 0 var(--space-md);
      }
      
      .menu-btn {
        display: flex;
      }
      
      .topbar-title {
        font-size: var(--font-size-lg);
      }
      
      .user-email {
        display: none;
      }
      
      .user-btn {
        padding: var(--space-xs);
      }
      
      .search-box {
        display: none;
      }
    }
    
    @media (min-width: 769px) and (max-width: 1024px) {
      .user-email {
        display: none;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class TopbarComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  
  toggleSidebar = output<void>();
  
  private readonly routeTitle = signal('admin.nav.dashboard');
  private readonly pageTitleService = inject(PageTitleService);
  /** override de page (PageTitleService) prioritaire sur le data.title de la route */
  readonly pageTitle = computed(() => this.pageTitleService.override()?.key ?? this.routeTitle());
  readonly pageTitleParams = computed<Record<string, unknown> | null>(
    () => this.pageTitleService.override()?.params ?? null
  );
  adminEmail = signal('');
  currentLang = signal('fr');
  showLanguageDropdown = signal(false);
  showUserDropdown = signal(false);
  
  ngOnInit(): void {
    const email = this.authService.email();
    if (email) {
      this.adminEmail.set(email);
    }
    this.currentLang.set(this.translate.currentLang || 'fr');
    this.updatePageTitle();
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(() => this.updatePageTitle());
  }

  /** Titre de la route la plus profonde (clé de traduction) ; l'override éventuel est géré par le computed */
  private updatePageTitle(): void {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const title = route.data['title'];
    if (typeof title === 'string' && title) {
      this.routeTitle.set(title);
    }
  }
  
  adminInitial(): string {
    return this.adminEmail().charAt(0).toUpperCase();
  }
  
  toggleLanguageDropdown(): void {
    this.showLanguageDropdown.update(v => !v);
    this.showUserDropdown.set(false);
  }
  
  hideLanguageDropdown(): void {
    this.showLanguageDropdown.set(false);
  }
  
  toggleUserDropdown(): void {
    this.showUserDropdown.update(v => !v);
    this.showLanguageDropdown.set(false);
  }
  
  hideUserDropdown(): void {
    this.showUserDropdown.set(false);
  }
  
  changeLanguage(lang: string): void {
    this.translate.use(lang);
    this.currentLang.set(lang);
  }
  
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
