import { Component, effect, inject, signal, OnInit } from '@angular/core';
import { Router, RouterOutlet, NavigationEnd } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { filter } from 'rxjs';
import { ThemeService } from './theme/theme.service';
import { ShopNavbarComponent } from './navbar/shop-navbar.component';
import { ShopFooterComponent } from './footer/shop-footer.component';
import { CartDrawerComponent } from './navbar/cart-drawer.component';
import { FavDrawerComponent } from './navbar/fav-drawer.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslateModule, ShopNavbarComponent, ShopFooterComponent, CartDrawerComponent, FavDrawerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('front');
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  // Instancié au démarrage : pose data-theme sur <html> (clair/sombre)
  private readonly themeService = inject(ThemeService);

  /** true sur /admin/** (applique la classe admin-main) */
  readonly isAdminRoute = signal(false);
  /** true sur /login, /register et /admin/** : la navbar boutique est masquée */
  readonly hideShopNavbar = signal(false);

  constructor() {
    // Titre d'onglet traduit (ex. « PromptPack »), mis à jour au chargement des traductions et au changement de langue
    this.translate.get('app.title').subscribe((t) => (document.title = t));
    this.translate.onLangChange.subscribe(() =>
      this.translate.get('app.title').subscribe((t) => (document.title = t))
    );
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
    // La navbar boutique gère elle-même le compteur de messages non lus
  }
}
