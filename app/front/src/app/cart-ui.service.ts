import { Injectable, signal } from '@angular/core';

/**
 * État UI du panier et de l'aperçu rapide (front uniquement) :
 * tiroir latéral, pop-up d'aperçu, et blocage du scroll de fond.
 */
@Injectable({ providedIn: 'root' })
export class CartUiService {
  readonly drawerOpen = signal(false);
  readonly quickViewSlug = signal<string | null>(null);
  /** slug du dernier pack ajouté (pour l'animation de la ligne dans le tiroir) */
  readonly lastAddedSlug = signal<string | null>(null);

  private scrollLocked = false;

  openDrawer(): void {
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

  openQuickView(slug: string): void {
    this.quickViewSlug.set(slug);
    this.lockScroll();
  }

  closeQuickView(): void {
    this.quickViewSlug.set(null);
    if (!this.drawerOpen()) this.unlockScroll();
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
    if (this.scrollLocked && !this.drawerOpen() && !this.quickViewSlug()) {
      document.body.style.overflow = '';
      this.scrollLocked = false;
    }
  }
}
