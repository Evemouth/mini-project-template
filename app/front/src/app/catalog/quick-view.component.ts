import { Component, HostListener, inject, signal, computed, effect, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackDetail } from '../pack.service';
import { CartService } from '../cart.service';
import { TranslationService } from '../translation.service';
import { CartUiService } from '../cart-ui.service';
import { StarRatingComponent } from '../admin/components/shared/star-rating.component';
import { FormatDatePipe } from '../shared/pipes/format-date.pipe';

/**
 * Pop-up d'aperçu rapide d'un pack (ouvert depuis le catalogue).
 * Zoom + fondu à l'ouverture, fermeture par croix / Échap / clic dehors,
 * focus sur la pop-up et scroll de fond bloqué. Feuille en bas sur mobile.
 */
@Component({
  selector: 'app-quick-view',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, StarRatingComponent, FormatDatePipe],
  templateUrl: './quick-view.component.html',
  styleUrl: './quick-view.component.css'
})
export class QuickViewComponent {
  private readonly packs = inject(PackService);
  readonly cart = inject(CartService);
  readonly ui = inject(CartUiService);
  private readonly translation = inject(TranslationService);

  readonly detail = signal<PackDetail | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  @ViewChild('dialog') dialog?: ElementRef<HTMLElement>;

  readonly favsKey = 'pp_favs';

  constructor() {
    // Charge le détail quand un slug est ouvert, focus la boîte de dialogue
    effect(() => {
      const slug = this.ui.quickViewSlug();
      if (slug) {
        this.loading.set(true);
        this.error.set(false);
        this.detail.set(null);
        this.packs.detail(slug).subscribe({
          next: (d) => { this.detail.set(d); this.loading.set(false); },
          error: () => { this.error.set(true); this.loading.set(false); }
        });
        setTimeout(() => this.dialog?.nativeElement.focus(), 50);
      }
    });
  }

  readonly recentReviews = computed(() => (this.detail()?.reviews ?? []).slice(0, 3));

  formatPrice(prix: number): string {
    const lang = this.translation.getCurrentLanguage();
    if (lang === 'en') return `€${prix.toFixed(2)}`;
    return `${prix.toFixed(2).replace('.', ',')} €`;
  }

  coverGradient(p: PackDetail): string {
    const t = p.tags?.[0] || p.slug;
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return `linear-gradient(135deg, hsl(${h}, 70%, 55%), hsl(${(h + 40) % 360}, 75%, 45%))`;
  }

  tagStyle(t: string): { background: string; color: string } {
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return { background: `hsl(${h}, 70%, 92%)`, color: `hsl(${h}, 65%, 32%)` };
  }

  isFav(slug: string): boolean {
    try { return (JSON.parse(localStorage.getItem(this.favsKey) || '[]') as string[]).includes(slug); } catch { return false; }
  }

  toggleFav(slug: string): void {
    try {
      const arr: string[] = JSON.parse(localStorage.getItem(this.favsKey) || '[]');
      const next = arr.includes(slug) ? arr.filter(s => s !== slug) : [...arr, slug];
      localStorage.setItem(this.favsKey, JSON.stringify(next));
      // force le re-rendu
      this.detail.update(d => d ? { ...d } : d);
    } catch { /* stockage indisponible */ }
  }

  addToCart(p: PackDetail): void {
    this.cart.add(p);
    this.ui.closeQuickView();
    this.ui.markAdded(p.slug);
  }

  close(): void {
    this.ui.closeQuickView();
  }

  /** Piège de focus simple : Tab reste dans la boîte de dialogue */
  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.close();
      return;
    }
    if (event.key === 'Tab' && this.dialog) {
      const focusables = this.dialog.nativeElement.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }
}
