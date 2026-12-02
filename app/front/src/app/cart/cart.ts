import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CartService, MAX_QTY } from '../cart.service';
import { OrderService, OrderView } from '../order.service';
import { TranslationService } from '../translation.service';

/**
 * Page /cart : liste des lignes avec case à cocher + sélecteur de quantité,
 * et résumé collant à droite. La commande n'envoie que les lignes cochées
 * (nouvelle forme { items: [{slug, quantity}] }) ; après succès, seules les
 * lignes commandées sont retirées du panier.
 */
@Component({
  selector: 'app-cart',
  imports: [CommonModule, RouterLink, TranslateModule],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class Cart {
  protected readonly cart = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly translation = inject(TranslationService);

  readonly error = signal<string | null>(null);
  readonly busy = signal(false);
  /** slugs décochés (tout est coché par défaut) */
  readonly deselected = signal<Set<string>>(new Set());
  /** lignes en cours de suppression (animation de sortie) */
  readonly removing = signal<Set<string>>(new Set());
  readonly pulsing = signal<string | null>(null);
  readonly successOrder = signal<OrderView | null>(null);
  readonly maxQty = MAX_QTY;

  readonly selectedLines = computed(() =>
    this.cart.items().filter((l) => this.isSelected(l.pack.slug))
  );
  readonly selectedCount = computed(() =>
    this.selectedLines().reduce((s, l) => s + l.quantity, 0)
  );
  readonly selectedTotal = computed(() =>
    this.selectedLines().reduce((s, l) => s + l.pack.prix * l.quantity, 0)
  );
  readonly allSelected = computed(() =>
    this.cart.items().length > 0 && this.cart.items().every((l) => this.isSelected(l.pack.slug))
  );

  isSelected(slug: string): boolean {
    return !this.deselected().has(slug);
  }

  toggleSelected(slug: string): void {
    this.deselected.update((set) => {
      const next = new Set(set);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  }

  toggleAll(): void {
    if (this.allSelected()) {
      this.deselected.set(new Set(this.cart.items().map((l) => l.pack.slug)));
    } else {
      this.deselected.set(new Set());
    }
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

  removeLine(slug: string): void {
    this.removing.update((s) => new Set(s).add(slug));
    setTimeout(() => {
      this.cart.remove(slug);
      this.removing.update((s) => { const n = new Set(s); n.delete(slug); return n; });
    }, 260);
  }

  clearCart(): void {
    this.cart.clear();
    this.deselected.set(new Set());
  }

  checkout(): void {
    const lines = this.selectedLines().map((l) => ({ slug: l.pack.slug, quantity: l.quantity }));
    if (lines.length === 0 || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    // Avant le paiement, revérifie que chaque pack existe encore et est publié :
    // si un pack a disparu, on retire la ligne, on recalcule et on bloque la
    // commande pour que l'utilisateur revoie son panier (message traduit).
    this.cart.revalidate().subscribe({
      next: (removed) => {
        if (removed > 0) {
          this.error.set(this.translate.instant('cart.unavailable_removed', { count: removed }));
          this.busy.set(false);
          return;
        }
        const fresh = this.selectedLines().map((l) => ({ slug: l.pack.slug, quantity: l.quantity }));
        if (fresh.length === 0) {
          this.busy.set(false);
          return;
        }
        this.placeOrder(fresh);
      }
    });
  }

  private placeOrder(lines: { slug: string; quantity: number }[]): void {
    this.orders.createFromLines(lines).subscribe({
      next: (order) => {
        this.orders.pay(order.id).subscribe({
          next: () => {
            // ne retire du panier QUE les lignes commandées
            this.cart.removeSlugs(lines.map((l) => l.slug));
            this.busy.set(false);
            this.successOrder.set(order);
          },
          error: (e) => this.fail(e)
        });
      },
      error: (e) => this.fail(e)
    });
  }

  private fail(e: unknown): void {
    const err = e as { error?: unknown; status?: number };
    const body = err?.error;
    const msg =
      typeof body === 'string' && body ? body :
      body && typeof body === 'object' && typeof (body as { message?: unknown }).message === 'string' && (body as { message: string }).message
        ? (body as { message: string }).message
        : null;
    this.error.set(msg || this.translate.instant('cart.error.order_failed'));
    this.busy.set(false);
  }

  viewOrders(): void {
    this.router.navigate(['/orders']);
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

  tagStyle(t: string): { background: string; color: string } {
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return { background: `hsl(${h}, 70%, 92%)`, color: `hsl(${h}, 65%, 32%)` };
  }
}
