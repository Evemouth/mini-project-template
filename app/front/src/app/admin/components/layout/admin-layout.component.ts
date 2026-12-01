import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, ActivatedRoute } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SidebarComponent } from './sidebar.component';
import { TopbarComponent } from './topbar.component';
import { FooterComponent } from './footer.component';
import { AuthService } from '../../../auth/auth.service';

/**
 * Layout principal de l'interface admin
 * 
 * Structure :
 * - Sidebar (réductible)
 * - Topbar (avec menu mobile)
 * - Contenu principal
 * - Footer
 */
@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    TranslateModule,
    SidebarComponent,
    TopbarComponent,
    FooterComponent
  ],
  template: `
    <div class="admin-layout">
      <!-- Sidebar -->
      <app-admin-sidebar #sidebar />
      
      <!-- Contenu principal -->
      <div class="main-container">
        <!-- Topbar -->
        <app-admin-topbar (toggleSidebar)="toggleSidebar(sidebar)" />
        
        <!-- Contenu -->
        <main class="content">
          <router-outlet />
        </main>
        
        <!-- Footer -->
        <app-admin-footer />
      </div>
    </div>
  `,
  styles: [`
    .admin-layout {
      display: flex;
      min-height: 100vh;
      background: var(--bg-primary);
      color: var(--text-primary);
      transition: background-color var(--transition-slow), color var(--transition-slow);
    }
    
    .main-container {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      margin-left: 260px;
      transition: margin-left var(--transition-slow);
    }
    
    .content {
      flex: 1;
      padding: var(--space-lg);
      max-width: 1400px;
      margin: 0 auto;
      width: 100%;
    }
    
    /* Animation d'entrée de page */
    :host ::ng-deep router-outlet + * {
      animation: fadeIn 0.3s ease-out;
    }
    
    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    /* Sidebar fermée --> contenu prend toute la largeur */
    .admin-layout.sidebar-collapsed .main-container {
      margin-left: var(--sidebar-collapsed);
    }
    
    /* Responsive - Mobile */
    @media (max-width: 1024px) {
      .main-container {
        margin-left: var(--sidebar-width);
      }
      
      .admin-layout.sidebar-collapsed .main-container {
        margin-left: var(--sidebar-collapsed);
      }
    }
    
    @media (max-width: 768px) {
      .admin-layout {
        flex-direction: column;
      }
      
      .main-container {
        margin-left: 0;
      }
      
      .content {
        padding: var(--space-md);
      }
    }
  `],
  host: {
    'class': 'block',
    '[class.sidebar-collapsed]': 'sidebarCollapsed()'
  }
})
export class AdminLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  
  sidebarCollapsed = signal(false);
  pageTitle = signal('admin.nav.dashboard');
  
  ngOnInit(): void {
    // Mettre à jour le titre de la page en fonction de la route
    this.router.events.subscribe(() => {
      const route = this.route.firstChild;
      if (route) {
        const title = route.snapshot.data['title'] || 'admin.nav.dashboard';
        this.pageTitle.set(title);
      }
    });
  }
  
  toggleSidebar(sidebar: SidebarComponent): void {
    this.sidebarCollapsed.update(v => !v);
    // Pour mobile : ouvrir/fermer le menu tiroir
    if (window.innerWidth <= 900) {
      sidebar.mobileOpen.update(v => !v);
    }
  }
}
