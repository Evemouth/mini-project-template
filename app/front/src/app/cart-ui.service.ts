import { Injectable, signal } from '@angular/core';

/**
 * État UI du panier, des favoris et de l'aperçu rapide (front uniquement) :
 * les deux tiroirs (panier / favoris) sont mutuellement exclusifs, le pop-up
 * d'aperçu est indépendant, et le scroll de fond est bloqué tant qu'un
 * overlay est ouvert.
 */
@Injectable({ providedIn: 'root' })
export class CartUiService {
  readonly drawerOpen = signal(false);
  readonly favDrawerOpen = signal(false);
  readonly quickViewSlug = signal<string | null>(null);
  /** slug du dernier pack ajouté (pour l'animation de la ligne dans le tiroir) */
  readonly lastAddedSlug = signal<string | null>(null);

  private scrollLocked = false;

  openDrawer(): void {
    this.favDrawerOpen.set(false);
    this.drawerOpen.set(true);
    this.lockScroll();
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
    this.unlockScroll();
  }

  toggleDrawer(): void {
    this.drawerOpen() ? this.closeDrawer() : this.openDrawer();
  }

  openFavDrawer(): void {
    this.drawerOpen.set(false);
    this.favDrawerOpen.set(true);
    this.lockScroll();
  }

  closeFavDrawer(): void {
    this.favDrawerOpen.set(false);
    this.unlockScroll();
  }

  toggleFavDrawer(): void {
    this.favDrawerOpen() ? this.closeFavDrawer() : this.openFavDrawer();
  }

  openQuickView(slug: string): void {
    this.quickViewSlug.set(slug);
    this.lockScroll();
  }

  closeQuickView(): void {
    this.quickViewSlug.set(null);
    this.unlockScroll();
  }

  markAdded(slug: string): void {
    this.lastAddedSlug.set(slug);
    this.openDrawer();
  }

  private lockScroll(): void {
    if (!this.scrollLocked) {
      document.body.style.overflow = 'hidden';
      this.scrollLocked = true;
    }
  }

  private unlockScroll(): void {
    if (this.scrollLocked && !this.drawerOpen() && !this.favDrawerOpen() && !this.quickViewSlug()) {
      document.body.style.overflow = '';
      this.scrollLocked = false;
    }
  }
}
