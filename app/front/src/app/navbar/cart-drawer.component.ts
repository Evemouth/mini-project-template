import { Component, HostListener, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CartService, MAX_QTY } from '../cart.service';
import { TranslationService } from '../translation.service';
import { CartUiService } from '../cart-ui.service';

/**
 * Tiroir du panier : glisse depuis la droite (gauche en arabe),
 * fond assombri, fermeture par croix / Échap / clic dehors.
 */
@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule],
  templateUrl: './cart-drawer.component.html',
  styleUrl: './cart-drawer.component.css'
})
export class CartDrawerComponent {
  readonly cart = inject(CartService);
  readonly ui = inject(CartUiService);
  readonly maxQty = MAX_QTY;
  readonly pulsing = signal<string | null>(null);
  private readonly router = inject(Router);
  private readonly translation = inject(TranslationService);

  constructor() {
    // À chaque ouverture du tiroir, revérifie que les packs existent encore
    // (supprimés / dépubliés retirés + notice affichée)
    effect(() => {
      if (this.ui.drawerOpen()) this.cart.revalidate().subscribe();
    });
  }

  formatPrice(prix: number): string {
    const lang = this.translation.getCurrentLanguage();
    if (lang === 'en') return `€${prix.toFixed(2)}`;
    return `${prix.toFixed(2).replace('.', ',')} €`;
  }

  coverGradient(slug: string): string {
    let hash = 0;
    for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return `linear-gradient(135deg, hsl(${h}, 70%, 55%), hsl(${(h + 40) % 360}, 75%, 45%))`;
  }

  remove(slug: string): void {
    this.cart.remove(slug);
  }

  inc(slug: string): void {
    this.cart.setQuantity(slug, this.cart.quantityOf(slug) + 1);
    this.pulse(slug);
  }

  dec(slug: string): void {
    this.cart.setQuantity(slug, this.cart.quantityOf(slug) - 1);
    this.pulse(slug);
  }

  private pulse(slug: string): void {
    this.pulsing.set(slug);
    setTimeout(() => this.pulsing.set(null), 350);
  }

  isJustAdded(slug: string): boolean {
    return this.ui.lastAddedSlug() === slug;
  }

  goToCart(): void {
    this.ui.closeDrawer();
    this.router.navigate(['/cart']);
  }

  close(): void {
    this.ui.closeDrawer();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.ui.drawerOpen()) this.close();
  }
}
