import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackSummary } from '../pack.service';
import { CartService } from '../cart.service';
import { FavoritesService } from '../favorites.service';
import { TranslationService } from '../translation.service';
import { CartUiService } from '../cart-ui.service';
import { StarRatingComponent } from '../admin/components/shared/star-rating.component';

/**
 * Tiroir « Mes favoris » : même style que le tiroir du panier (glisse depuis
 * la droite, gauche en arabe), liste des packs favoris résolus via l'API,
 * ajout au panier, retrait des favoris, clic sur le nom = aperçu rapide.
 */
@Component({
  selector: 'app-fav-drawer',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, StarRatingComponent],
  templateUrl: './fav-drawer.component.html',
  styleUrl: './fav-drawer.component.css'
})
export class FavDrawerComponent {
  readonly favs = inject(FavoritesService);
  readonly cart = inject(CartService);
  readonly ui = inject(CartUiService);
  private readonly packs = inject(PackService);
  private readonly translation = inject(TranslationService);

  /** tous les packs (pour résoudre les slugs favoris et valider la dispo) */
  private readonly all = signal<PackSummary[]>([]);
  readonly loading = signal(false);

  readonly favPacks = computed(() => {
    const favSlugs = this.favs.slugs();
    return this.all().filter((p) => favSlugs.includes(p.slug));
  });

  constructor() {
    // recharge la liste à chaque ouverture du tiroir
    effect(() => {
      if (this.ui.favDrawerOpen()) {
        this.loading.set(true);
        this.packs.list().subscribe({
          next: (all) => { this.all.set(all); this.loading.set(false); },
          error: () => this.loading.set(false)
        });
      }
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

  addToCart(p: PackSummary): void {
    this.cart.add(p);
    this.ui.markAdded(p.slug); // ouvre le tiroir panier (exclut celui-ci)
  }

  openQuickView(slug: string): void {
    this.ui.closeFavDrawer();
    this.ui.openQuickView(slug);
  }

  removeFav(slug: string): void {
    this.favs.remove(slug);
  }

  close(): void {
    this.ui.closeFavDrawer();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.ui.favDrawerOpen()) this.close();
  }
}
