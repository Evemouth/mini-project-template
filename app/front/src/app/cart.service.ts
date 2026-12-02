import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { PackService, PackSummary } from './pack.service';
import { AuthService } from './auth/auth.service';

const CART_KEY_PREFIX = 'pp_cart_';

/**
 * Panier de la boutique, persisté dans localStorage par utilisateur
 * (clé pp_cart_<email>, pp_cart_guest sinon) : il survit à un F5 et revient
 * à la prochaine connexion du même compte (la sauvegarde n'est jamais
 * supprimée à la déconnexion). Au chargement, les packs sont revérifiés
 * contre /api/packs : ceux qui n'existent plus sont retirés et signalés
 * via `notice`. Le panier n'est vidé que sur commande réussie (clear())
 * ou vidage manuel.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly packs = inject(PackService);
  private readonly auth = inject(AuthService);

  readonly items = signal<PackSummary[]>([]);
  /** nombre de packs retirés car plus disponibles au dernier chargement */
  readonly notice = signal<number | null>(null);

  readonly count = computed(() => this.items().length);
  readonly total = computed(() =>
    this.items().reduce((sum, p) => sum + p.prix, 0)
  );

  private storageKey = '';

  constructor() {
    // (re)charge le panier quand le compte change
    effect(() => {
      this.loadFor(this.auth.email());
    });
    // persiste à chaque changement
    effect(() => {
      const key = this.storageKey;
      if (key) {
        try {
          localStorage.setItem(key, JSON.stringify(this.items()));
        } catch { /* stockage indisponible */ }
      }
    });
  }

  has(slug: string): boolean {
    return this.items().some((p) => p.slug === slug);
  }

  add(pack: PackSummary): void {
    if (!this.has(pack.slug)) {
      this.items.update((items) => [...items, pack]);
    }
  }

  remove(slug: string): void {
    this.items.update((items) => items.filter((p) => p.slug !== slug));
  }

  clear(): void {
    this.items.set([]);
  }

  clearNotice(): void {
    this.notice.set(null);
  }

  private loadFor(email: string | null): void {
    this.storageKey = CART_KEY_PREFIX + (email ?? 'guest');
    let saved: PackSummary[] = [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) saved = parsed;
    } catch { /* stockage illisible : on repart à vide */ }

    if (saved.length === 0) {
      this.items.set([]);
      this.notice.set(null);
      return;
    }
    // revérifie les packs avec l'API existante
    this.packs.list().subscribe({
      next: (all) => {
        const bySlug = new Map(all.map((p) => [p.slug, p]));
        const valid = saved
          .filter((p) => bySlug.has(p.slug))
          .map((p) => bySlug.get(p.slug)!);
        const removed = saved.length - valid.length;
        this.items.set(valid);
        this.notice.set(removed > 0 ? removed : null);
      },
      error: () => {
        // API indisponible : garde le panier sauvegardé tel quel
        this.items.set(saved);
        this.notice.set(null);
      }
    });
  }
}
