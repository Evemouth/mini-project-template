import { Component, inject, signal, OnInit } from '@angular/core';
import { Router, RouterLink, RouterOutlet, ActivatedRoute, NavigationEnd } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { filter } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { CartService } from './cart.service';
import { MessageService } from './messaging/message.service';
import { LanguageSelectorComponent } from './language-selector/language-selector.component';
import { ThemeService } from './theme/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, LanguageSelectorComponent, TranslateModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('front');
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  // Instancié au démarrage : pose data-theme sur <html> (clair/sombre)
  private readonly themeService = inject(ThemeService);
  
  unreadCount = signal(0);
  /** true sur /admin/** (applique la classe admin-main) */
  readonly isAdminRoute = signal(false);
  /** true sur /login, /register et /admin/** : la navbar boutique est masquée */
  readonly hideShopNavbar = signal(false);

  constructor() {
    // Mise à jour dès le premier chargement (F5 direct) puis à chaque NavigationEnd
    this.updateRouteFlags(this.router.url || window.location.pathname);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => this.updateRouteFlags(e.urlAfterRedirects));
  }

  private updateRouteFlags(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.isAdminRoute.set(path.startsWith('/admin'));
    this.hideShopNavbar.set(path.startsWith('/admin') || path === '/login' || path === '/register');
  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loadUnreadCount();
    }
  }

  loadUnreadCount(): void {
    this.messageService.getUnreadCount().subscribe({
      next: (count) => this.unreadCount.set(count)
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
