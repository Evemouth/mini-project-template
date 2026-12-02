import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from './auth/auth.service';

const FAVS_KEY_PREFIX = 'pp_favs_';
/** ancienne clé globale (avant la persistance par utilisateur) — migrée à la première lecture */
const LEGACY_KEY = 'pp_favs';

/**
 * Favoris de la boutique, persistés dans localStorage par utilisateur
 * (clé pp_favs_<email>, pp_favs_guest sinon). Signal partagé : les cœurs des
 * cartes, du pop-up d'aperçu rapide et la pastille de la navbar restent
 * synchronisés en direct.
 */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly auth = inject(AuthService);

  private readonly favs = signal<Set<string>>(new Set());

  readonly count = computed(() => this.favs().size);
  readonly slugs = computed(() => [...this.favs()]);

  private storageKey = '';

  constructor() {
    // (re)charge les favoris quand le compte change (connexion / déconnexion)
    effect(() => {
      this.loadFor(this.auth.email());
    });
    // persiste à chaque changement
    effect(() => {
      const key = this.storageKey;
      if (key) {
        try {
          localStorage.setItem(key, JSON.stringify([...this.favs()]));
        } catch { /* stockage indisponible */ }
      }
    });
  }

  has(slug: string): boolean {
    return this.favs().has(slug);
  }

  toggle(slug: string): void {
    this.favs.update((set) => {
      const next = new Set(set);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  }

  remove(slug: string): void {
    this.favs.update((set) => {
      const next = new Set(set);
      next.delete(slug);
      return next;
    });
  }

  private loadFor(email: string | null): void {
    this.storageKey = FAVS_KEY_PREFIX + (email ?? 'guest');
    let arr: unknown = null;
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw === null && localStorage.getItem(LEGACY_KEY) !== null) {
        // migre l'ancien stockage global vers la clé de ce compte
        localStorage.setItem(this.storageKey, localStorage.getItem(LEGACY_KEY)!);
        localStorage.removeItem(LEGACY_KEY);
        arr = JSON.parse(localStorage.getItem(this.storageKey)!);
      } else if (raw !== null) {
        arr = JSON.parse(raw);
      }
    } catch { /* stockage illisible : on repart à vide */ }
    this.favs.set(new Set(Array.isArray(arr) ? (arr as string[]) : []));
  }
}
