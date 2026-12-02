import { Component, HostListener, OnDestroy, OnInit, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../auth/auth.service';
import { CartService } from '../cart.service';
import { MessageService } from '../messaging/message.service';
import { ThemeToggleComponent } from '../admin/components/shared/theme-toggle.component';
import { LangMenuComponent } from './lang-menu.component';
import { CartUiService } from '../cart-ui.service';
import { FavoritesService } from '../favorites.service';

/**
 * Navbar de la boutique (partie client).
 * - Sticky, fond translucide avec flou, ombre au scroll
 * - Liens centraux avec icônes et soulignement animé
 * - Panier avec pastille, toggle de thème, menu de langue compact, menu utilisateur
 * - Tiroir mobile sous 900px
 * Tous les styles sont scopés sous .shop-navbar (voir le CSS du composant).
 */
@Component({
  selector: 'app-shop-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslateModule, ThemeToggleComponent, LangMenuComponent],
  templateUrl: './shop-navbar.component.html',
  styleUrl: './shop-navbar.component.css'
})
export class ShopNavbarComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly favs = inject(FavoritesService);
  readonly ui = inject(CartUiService);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);

  readonly scrolled = signal(false);
  readonly userMenuOpen = signal(false);
  readonly drawerOpen = signal(false);
  /** pastille de non lus partagée avec la page messages */
  readonly unreadCount = this.messages.unread;
  readonly cartBump = signal(false);
  readonly favBump = signal(false);
  private unreadTimer: any;

  constructor() {
    // Petite animation de la pastille panier quand le nombre change
    effect(() => {
      const c = this.cart.count();
      if (c >= 0) {
        this.cartBump.set(false);
        setTimeout(() => this.cartBump.set(true), 20);
      }
    });
    // idem pour la pastille favoris
    effect(() => {
      const c = this.favs.count();
      if (c >= 0) {
        this.favBump.set(false);
        setTimeout(() => this.favBump.set(true), 20);
      }
    });
  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loadUnreadCount();
      // rafraîchit la pastille toutes les 15 s (elle baisse quand on lit une conversation)
      this.unreadTimer = setInterval(() => {
        if (document.visibilityState === 'visible') this.loadUnreadCount();
      }, 15000);
    }
  }

  loadUnreadCount(): void {
    this.messages.refreshUnread();
  }

  ngOnDestroy(): void {
    clearInterval(this.unreadTimer);
  }

  toggleUserMenu(event?: Event): void {
    event?.stopPropagation();
    this.userMenuOpen.update(v => !v);
    this.drawerOpen.set(false);
  }

  toggleDrawer(event?: Event): void {
    event?.stopPropagation();
    this.drawerOpen.update(v => !v);
    this.userMenuOpen.set(false);
  }

  closeMenus(): void {
    this.userMenuOpen.set(false);
    this.drawerOpen.set(false);
  }

  logout(): void {
    this.closeMenus();
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  initial(email: string | null): string {
    return email ? email.charAt(0).toUpperCase() : '?';
  }

  avatarColor(email: string | null): string {
    const e = email || '';
    let hash = 0;
    for (let i = 0; i < e.length; i++) {
      hash = (hash * 31 + e.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 8);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenus();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-menu-wrap') && !target.closest('.drawer') && !target.closest('.burger-btn')) {
      this.userMenuOpen.set(false);
      this.drawerOpen.set(false);
    }
  }
}
