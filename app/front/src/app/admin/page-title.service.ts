import { Injectable, signal } from '@angular/core';

/**
 * Titre de page dynamique pour la topbar admin : une page peut surcharger
 * le data.title de sa route (ex. « Commandes de <email> »).
 */
@Injectable({ providedIn: 'root' })
export class PageTitleService {
  readonly override = signal<{ key: string; params?: Record<string, unknown> } | null>(null);
}
