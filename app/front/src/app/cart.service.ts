import { Injectable, computed, signal } from '@angular/core';
import { PackSummary } from './pack.service';

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly items = signal<PackSummary[]>([]);

  readonly count = computed(() => this.items().length);
  readonly total = computed(() =>
    this.items().reduce((sum, p) => sum + p.prix, 0)
  );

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
}
