import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { OrderService, OrderView } from '../order.service';
import { TranslationService } from '../translation.service';
import { FormatDatePipe } from '../shared/pipes/format-date.pipe';

type StatusFilter = 'ALL' | 'PAID' | 'PENDING';

/**
 * Page « Mes commandes » : une carte repliable par commande, badges de statut,
 * lignes avec quantité, filtres par statut, tri par date décroissante,
 * chargement par lots de 10 côté affichage.
 */
@Component({
  selector: 'app-orders',
  imports: [CommonModule, RouterLink, TranslateModule, FormatDatePipe],
  templateUrl: './orders.html',
  styleUrl: './orders.css'
})
export class Orders implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly translate = inject(TranslateService);
  private readonly translation = inject(TranslationService);

  readonly orders = signal<OrderView[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly filter = signal<StatusFilter>('ALL');
  readonly visibleCount = signal(10);
  /** ids des commandes dépliées (la plus récente est ouverte par défaut) */
  readonly openIds = signal<Set<number>>(new Set());

  readonly PAGE_SIZE = 10;

  /** tri date décroissante + filtre statut */
  readonly filtered = computed(() => {
    const f = this.filter();
    return this.orders()
      .filter((o) => f === 'ALL' || o.status === f)
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  });

  readonly visible = computed(() => this.filtered().slice(0, this.visibleCount()));
  readonly hasMore = computed(() => this.visibleCount() < this.filtered().length);

  /** total dépensé = somme des commandes PAID */
  readonly totalSpent = computed(() =>
    this.orders()
      .filter((o) => o.status === 'PAID')
      .reduce((s, o) => s + o.total, 0)
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.orderService.list().subscribe({
      next: (o) => {
        // tri date décroissante, la plus récente ouverte par défaut
        const sorted = o.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        this.orders.set(sorted);
        this.openIds.set(new Set(sorted.length ? [sorted[0].id] : []));
        this.loading.set(false);
      },
      error: () => {
        this.error.set(this.translate.instant('orders.error.load_failed'));
        this.loading.set(false);
      }
    });
  }

  setFilter(f: StatusFilter): void {
    this.filter.set(f);
    this.visibleCount.set(this.PAGE_SIZE);
  }

  countBy(status: string): number {
    return this.orders().filter((o) => o.status === status).length;
  }

  loadMore(): void {
    this.visibleCount.update((c) => c + this.PAGE_SIZE);
  }

  isOpen(id: number): boolean {
    return this.openIds().has(id);
  }

  toggle(id: number): void {
    this.openIds.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  payNow(order: OrderView): void {
    this.orderService.pay(order.id).subscribe({
      next: () => this.load(),
      error: () => this.error.set(this.translate.instant('orders.error.load_failed'))
    });
  }

  download(slug: string, name: string): void {
    this.orderService.download(slug).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slug}.md`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.error.set(this.translate.instant('orders.error.download_failed', { name }))
    });
  }

  formatPrice(prix: number): string {
    const lang = this.translation.getCurrentLanguage();
    if (lang === 'en') return `€${prix.toFixed(2)}`;
    return `${prix.toFixed(2).replace('.', ',')} €`;
  }

  /** même dégradé que la carte du catalogue (hash du slug) */
  coverGradient(slug: string): string {
    let hash = 0;
    for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return `linear-gradient(135deg, hsl(${h}, 70%, 55%), hsl(${(h + 40) % 360}, 75%, 45%))`;
  }
}
