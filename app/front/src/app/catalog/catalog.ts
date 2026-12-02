import { Component, OnInit, HostListener, ViewChild, ElementRef, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { PackService, PackSummary } from '../pack.service';
import { CartService } from '../cart.service';
import { TranslationService } from '../translation.service';
import { CartUiService } from '../cart-ui.service';
import { StarRatingComponent } from '../admin/components/shared/star-rating.component';
import { QuickViewComponent } from './quick-view.component';

const FAVS_KEY = 'pp_favs';

/**
 * Page d'accueil / catalogue de la boutique.
 * Garde le fonctionnement existant (routes, appels API list/tags, ajout au panier),
 * nouvelle vitrine : hero animé, catégories, barre d'outils, cartes grille/liste.
 */
@Component({
  selector: 'app-catalog',
  imports: [CommonModule, RouterLink, FormsModule, TranslateModule, StarRatingComponent, QuickViewComponent],
  templateUrl: './catalog.html',
  styleUrl: './catalog.css'
})
export class Catalog implements OnInit {
  private readonly packs = inject(PackService);
  readonly cart = inject(CartService);
  private readonly translate = inject(TranslateService);
  private readonly translation = inject(TranslationService);
  readonly ui = inject(CartUiService);

  readonly items = signal<PackSummary[]>([]);
  readonly allPacks = signal<PackSummary[]>([]);
  readonly tags = signal<string[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  query = '';
  readonly tag = signal('');
  readonly sort = signal('recent');
  readonly view = signal<'grid' | 'list'>('grid');
  /** incrémenté à chaque changement de filtre pour rejouer l'animation des cartes */
  readonly animKey = signal(0);

  readonly favs = signal<Set<string>>(this.readFavs());

  // Chiffres du hero (animés de 0 à la valeur)
  readonly statPacks = signal(0);
  readonly statRating = signal(0);
  readonly statReviews = signal(0);

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  private searchTimeout: any;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  readonly hasFilter = computed(() => this.query.trim() !== '' || this.tag() !== '' || this.sort() !== 'recent');

  readonly sortMenuOpen = signal(false);

  readonly sortOptions = [
    { value: 'recent', labelKey: 'catalog.sort.newest' },
    { value: 'prix_asc', labelKey: 'catalog.sort.price_low' },
    { value: 'prix_desc', labelKey: 'catalog.sort.price_high' },
    { value: 'note', labelKey: 'catalog.sort.popular' }
  ];

  readonly sortLabel = computed(() =>
    this.sortOptions.find(o => o.value === this.sort())?.labelKey ?? 'catalog.sort.newest'
  );

  /** Prix formaté selon la langue : « 6,00 € » en fr/ar, « €6.00 » en anglais */
  formatPrice(prix: number): string {
    const lang = this.translation.getCurrentLanguage();
    if (lang === 'en') return `€${prix.toFixed(2)}`;
    return `${prix.toFixed(2).replace('.', ',')} €`;
  }

  toggleSortMenu(event: Event): void {
    event.stopPropagation();
    this.sortMenuOpen.update(v => !v);
  }

  selectSort(value: string): void {
    this.sort.set(value);
    this.sortMenuOpen.set(false);
    this.refresh();
  }

  readonly heroStats = computed(() => {
    const all = this.allPacks();
    const rated = all.filter(p => p.reviewCount > 0);
    const avg = rated.length
      ? rated.reduce((s, p) => s + p.averageRating * p.reviewCount, 0) / rated.reduce((s, p) => s + p.reviewCount, 0)
      : 0;
    return {
      packs: all.length,
      rating: avg,
      reviews: all.reduce((s, p) => s + p.reviewCount, 0)
    };
  });

  ngOnInit(): void {
    this.packs.tags().subscribe({ next: (t) => this.tags.set(t), error: () => {} });
    // Tous les packs pour les statistiques du hero
    this.packs.list().subscribe({
      next: (all) => {
        this.allPacks.set(all);
        this.animateStats();
      },
      error: () => {}
    });
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.error.set(null);
    this.packs.list(this.query.trim(), this.tag(), this.sort()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
        this.animKey.update(k => k + 1);
      },
      error: () => {
        this.error.set('catalog.load_error');
        this.loading.set(false);
      }
    });
  }

  onQueryChange(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.refresh(), 250);
  }

  setTag(t: string): void {
    this.tag.update(cur => (cur === t ? '' : t));
    this.refresh();
  }

  setSort(s: string): void {
    this.sort.set(s);
    this.refresh();
  }

  setView(v: 'grid' | 'list'): void {
    this.view.set(v);
  }

  reset(): void {
    this.query = '';
    this.tag.set('');
    this.sort.set('recent');
    this.refresh();
  }

  addToCart(p: PackSummary): void {
    this.cart.add(p);
    // ouvre le tiroir avec l'animation sur la ligne ajoutée
    this.ui.markAdded(p.slug);
  }

  openQuickView(slug: string): void {
    this.ui.openQuickView(slug);
  }

  toggleFav(slug: string): void {
    this.favs.update(set => {
      const next = new Set(set);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      try { localStorage.setItem(FAVS_KEY, JSON.stringify([...next])); } catch {}
      return next;
    });
  }

  isFav(slug: string): boolean {
    return this.favs().has(slug);
  }

  private readFavs(): Set<string> {
    try {
      const raw = localStorage.getItem(FAVS_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  /** Teinte de la couverture dérivée du premier tag */
  coverGradient(p: PackSummary): string {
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

  private animateStats(): void {
    const target = this.heroStats();
    if (this.reducedMotion) {
      this.statPacks.set(target.packs);
      this.statRating.set(target.rating);
      this.statReviews.set(target.reviews);
      return;
    }
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      this.statPacks.set(Math.round(target.packs * eased));
      this.statRating.set(target.rating * eased);
      this.statReviews.set(Math.round(target.reviews * eased));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** Raccourci "/" pour focaliser la recherche */
  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === '/' && this.searchInput) {
      const el = event.target as HTMLElement;
      const tag = el?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        event.preventDefault();
        this.searchInput.nativeElement.focus();
      }
    }
    if (event.key === 'Escape') {
      this.sortMenuOpen.set(false);
    }
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.sortMenuOpen.set(false);
  }
}
