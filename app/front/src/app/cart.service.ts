import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { PackService, PackSummary } from './pack.service';
import { AuthService } from './auth/auth.service';

const CART_KEY_PREFIX = 'pp_cart_';
/** quantité max par ligne */
export const MAX_QTY = 10;

export interface CartLine {
  pack: PackSummary;
  quantity: number;
}

/**
 * Panier de la boutique : lignes { pack, quantity } (1..10), persisté dans
 * localStorage par utilisateur (clé pp_cart_<email>, pp_cart_guest sinon).
 * L'ancien format sauvegardé (liste plate de packs) est migré en quantité 1.
 * Au chargement, les packs sont revérifiés contre /api/packs : ceux qui
 * n'existent plus sont retirés et signalés via `notice`.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly packs = inject(PackService);
  private readonly auth = inject(AuthService);

  readonly items = signal<CartLine[]>([]);
  /** nombre de packs retirés car plus disponibles au dernier chargement */
  readonly notice = signal<number | null>(null);

  /** total des quantités (pastille navbar) */
  readonly count = computed(() => this.items().reduce((s, l) => s + l.quantity, 0));
  /** total général = Σ prix × quantité */
  readonly total = computed(() =>
    this.items().reduce((s, l) => s + l.pack.prix * l.quantity, 0)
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
    return this.items().some((l) => l.pack.slug === slug);
  }

  quantityOf(slug: string): number {
    return this.items().find((l) => l.pack.slug === slug)?.quantity ?? 0;
  }

  /** Ajoute un pack ; s'il est déjà présent, augmente sa quantité (max 10). */
  add(pack: PackSummary): void {
    this.items.update((lines) => {
      const i = lines.findIndex((l) => l.pack.slug === pack.slug);
      if (i === -1) return [...lines, { pack, quantity: 1 }];
      const next = [...lines];
      next[i] = { ...next[i], quantity: Math.min(MAX_QTY, next[i].quantity + 1) };
      return next;
    });
  }

  /** Fixe la quantité d'une ligne (bornée 1..10) ; quantité <= 0 supprime la ligne. */
  setQuantity(slug: string, quantity: number): void {
    if (quantity <= 0) {
      this.remove(slug);
      return;
    }
    const q = Math.min(MAX_QTY, Math.max(1, Math.round(quantity)));
    this.items.update((lines) =>
      lines.map((l) => (l.pack.slug === slug ? { ...l, quantity: q } : l))
    );
  }

  remove(slug: string): void {
    this.items.update((lines) => lines.filter((l) => l.pack.slug !== slug));
  }

  /** Retire plusieurs lignes d'un coup (après commande réussie). */
  removeSlugs(slugs: string[]): void {
    const set = new Set(slugs);
    this.items.update((lines) => lines.filter((l) => !set.has(l.pack.slug)));
  }

  clear(): void {
    this.items.set([]);
  }

  clearNotice(): void {
    this.notice.set(null);
  }

  /**
   * Revérifie le panier courant contre /api/packs (packs publiés) :
   * les packs supprimés ou dépubliés sont retirés, le total est recalculé
   * via les computed, et `notice` reçoit le nombre de packs retirés.
   * Retourne le nombre de lignes retirées (0 si l'API est indisponible).
   * Appelé au chargement, à l'ouverture du tiroir et avant le paiement.
   */
  revalidate(): Observable<number> {
    // untracked : ne doit pas créer de dépendance de signal (appelé depuis un effect)
    return this.checkAgainstApi(untracked(this.items));
  }

  private loadFor(email: string | null): void {
    this.storageKey = CART_KEY_PREFIX + (email ?? 'guest');
    let saved: CartLine[] = [];
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) saved = this.migrate(parsed);
    } catch { /* stockage illisible : on repart à vide */ }

    if (saved.length === 0) {
      this.items.set([]);
      this.notice.set(null);
      return;
    }
    // revérifie les packs avec l'API existante
    this.checkAgainstApi(saved).subscribe({
      error: () => {
        // API indisponible : garde le panier sauvegardé tel quel
        this.items.set(saved);
        this.notice.set(null);
      }
    });
  }

  private checkAgainstApi(saved: CartLine[]): Observable<number> {
    if (saved.length === 0) {
      this.items.set([]);
      this.notice.set(null);
      return of(0);
    }
    return this.packs.list().pipe(
      map((all) => {
        const bySlug = new Map(all.map((p) => [p.slug, p]));
        const valid = saved
          .filter((l) => bySlug.has(l.pack.slug))
          .map((l) => ({ pack: bySlug.get(l.pack.slug)!, quantity: l.quantity }));
        const removed = saved.length - valid.length;
        this.items.set(valid);
        this.notice.set(removed > 0 ? removed : null);
        return removed;
      }),
      catchError(() => {
        this.notice.set(null);
        return of(0);
      })
    );
  }

  /** Ancien format = liste plate de PackSummary → lignes quantité 1. */
  private migrate(parsed: unknown[]): CartLine[] {
    return (parsed as Array<CartLine & PackSummary>).map((el) =>
      el && typeof el === 'object' && el.pack && typeof el.quantity === 'number'
        ? { pack: el.pack, quantity: el.quantity }
        : { pack: el as unknown as PackSummary, quantity: 1 }
    );
  }
}
