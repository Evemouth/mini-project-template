import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AdminService, AdminOrderView, UserAdminView } from '../../admin.service';
import { BadgeComponent } from '../shared/badge.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';
import { PageTitleService } from '../../page-title.service';

@Component({
  selector: 'app-user-orders',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    BadgeComponent,
    SkeletonLoaderComponent,
    FormatDatePipe
  ],
  template: `
    <div class="user-orders">
      <!-- En-tête -->
      <div class="user-orders-header">
        <button class="btn btn-secondary" [routerLink]="['/admin/users']">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12,19 5,12 12,5"/>
          </svg>
          <span>{{ 'admin.back_to_users' | translate }}</span>
        </button>
      </div>

      @if (loading()) {
        <app-skeleton-loader type="custom" height="400px" />
      } @else if (error()) {
        <div class="error-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p>{{ error() }}</p>
          <button class="btn btn-primary" (click)="load()">{{ 'admin.retry' | translate }}</button>
        </div>
      } @else {
        <!-- Carte utilisateur -->
        @if (user(); as u) {
          <div class="user-card">
            <span class="avatar" [style.background]="avatarColor(u.email)">{{ initial(u.email) }}</span>
            <div class="user-card-main">
              <div class="user-card-top">
                <h1>{{ u.email }}</h1>
                <app-badge [variant]="userRole(u) === 'ADMIN' ? 'primary' : 'secondary'" [rounded]="true">
                  {{ (userRole(u) === 'ADMIN' ? 'admin.role_admin' : 'admin.role_user') | translate }}
                </app-badge>
              </div>
              <div class="user-card-meta">
                <span class="date-cell" [title]="u.createdAt | formatDate:'full'">
                  <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {{ 'admin.joined' | translate }} {{ u.createdAt | formatDate }}
                </span>
                <span>{{ u.totalOrders ?? orders().length }} {{ 'admin.orders_count' | translate }}</span>
                <span class="spent">{{ formatPrice(u.totalSpent) }}</span>
              </div>
            </div>
          </div>
        } @else {
          <h1 class="page-title">{{ 'admin.user_not_found' | translate }}</h1>
        }

        <!-- Liste des commandes en accordéons -->
        @if (orders().length === 0) {
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
            <p>{{ 'admin.no_user_orders' | translate }}</p>
          </div>
        } @else {
          <div class="orders-accordion">
            @for (order of orders(); track order.id; let i = $index) {
              <div
                class="order-acc"
                [class.open]="expandedId() === order.id"
                [style.animation-delay.ms]="i * 60"
              >
                <button type="button" class="acc-header" (click)="toggle(order.id)" [attr.aria-expanded]="expandedId() === order.id">
                  <span class="acc-num">#{{ order.id }}</span>
                  <span class="date-cell" [title]="order.createdAt | formatDate:'full'">
                    <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    {{ order.createdAt | formatDate }}
                  </span>
                  <app-badge [variant]="getStatusVariant(order.status)" [rounded]="true">
                    {{ getStatusText(order.status) | translate }}
                  </app-badge>
                  <span class="acc-total">{{ formatPrice(order.total) }}</span>
                  <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6,9 12,15 18,9"/>
                  </svg>
                </button>
                <div class="acc-body" [class.open]="expandedId() === order.id">
                  <div class="acc-inner">
                    <div class="acc-items">
                      @for (item of order.items; track item.id) {
                        <div class="acc-item">
                          <div class="item-info">
                            <span class="item-name" [title]="item.packName">{{ item.packName }}</span>
                            <span class="item-slug">{{ item.packSlug }}</span>
                          </div>
                          <span class="item-qty-price">{{ itemQty(item) }} × {{ formatPrice(item.prix) }}</span>
                          <span class="item-total">{{ formatPrice(item.prix * itemQty(item)) }}</span>
                        </div>
                      }
                    </div>
                    <div class="acc-footer">
                      <span>{{ 'admin.total' | translate }}</span>
                      <span class="acc-footer-total">{{ formatPrice(order.total) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .user-orders {
      padding: var(--space-lg);
      max-width: 1000px;
      margin: 0 auto;
    }

    .user-orders-header {
      margin-bottom: var(--space-xl);
    }

    .user-orders-header .btn svg {
      width: 18px;
      height: 18px;
    }

    .page-title {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
    }

    .user-card {
      display: flex;
      align-items: center;
      gap: var(--space-lg);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      margin-bottom: var(--space-xl);
    }

    .avatar {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-xl);
      flex-shrink: 0;
    }

    .user-card-main {
      min-width: 0;
      flex: 1;
    }

    .user-card-top {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      flex-wrap: wrap;
      margin-bottom: var(--space-xs);
    }

    .user-card-top h1 {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-card-meta {
      display: flex;
      align-items: center;
      gap: var(--space-lg);
      flex-wrap: wrap;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }

    .user-card-meta .spent {
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .date-cell {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
      white-space: nowrap;
    }

    .clock-icon {
      width: 12px;
      height: 12px;
      flex-shrink: 0;
    }

    /* Badges : pastille ronde devant le texte */
    app-badge ::ng-deep .badge {
      gap: 6px;
    }
    app-badge ::ng-deep .badge::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      flex-shrink: 0;
    }

    /* Accordéons de commandes */
    .orders-accordion {
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }

    .order-acc {
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      overflow: hidden;
      transition: box-shadow var(--transition);
    }

    .order-acc:hover {
      box-shadow: var(--shadow-md);
    }

    .acc-header {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      width: 100%;
      padding: var(--space-md) var(--space-lg);
      border: none;
      background: transparent;
      color: var(--text-primary);
      cursor: pointer;
      text-align: left;
      font-size: var(--font-size-sm);
    }

    .acc-num {
      font-weight: var(--font-weight-bold);
      min-width: 48px;
    }

    .acc-total {
      margin-left: auto;
      font-weight: var(--font-weight-semibold);
      white-space: nowrap;
    }

    .chevron {
      width: 16px;
      height: 16px;
      color: var(--text-tertiary);
      transition: transform var(--transition);
      flex-shrink: 0;
    }

    .order-acc.open .chevron {
      transform: rotate(180deg);
    }

    /* Dépliage fluide de l'accordéon (grid 0fr -> 1fr) */
    .acc-body {
      display: grid;
      grid-template-rows: 0fr;
      transition: grid-template-rows 0.3s ease;
    }

    .acc-body.open {
      grid-template-rows: 1fr;
    }

    .acc-inner {
      overflow: hidden;
      min-height: 0;
    }

    .acc-items {
      border-top: 1px solid var(--border-light);
      padding: var(--space-sm) var(--space-lg);
    }

    .acc-item {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-sm) 0;
      border-bottom: 1px solid var(--border-light);
    }

    .acc-item:last-child {
      border-bottom: none;
    }

    .item-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .item-name {
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-sm);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-slug {
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-qty-price {
      white-space: nowrap;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }

    .item-total {
      white-space: nowrap;
      min-width: 80px;
      text-align: right;
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-sm);
    }

    .acc-footer {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-sm) var(--space-lg) var(--space-md);
      border-top: 1px solid var(--border-light);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }

    .acc-footer-total {
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-md);
      color: var(--text-primary);
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-xl);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      color: var(--text-secondary);
    }

    .empty-state svg {
      width: 64px;
      height: 64px;
      color: var(--text-tertiary);
    }

    .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-xl);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
    }

    .error-state svg {
      width: 48px;
      height: 48px;
      color: var(--danger);
    }

    /* Animations d'entrée (désactivées si prefers-reduced-motion) */
    @media (prefers-reduced-motion: no-preference) {
      .order-acc {
        animation: rowIn 0.4s ease backwards;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .acc-body,
      .chevron {
        transition: none;
      }
    }

    @keyframes rowIn {
      from { opacity: 0; transform: translateY(6px); }
    }

    @media (max-width: 768px) {
      .user-card {
        flex-direction: column;
        align-items: flex-start;
      }

      .acc-header {
        flex-wrap: wrap;
      }
    }
  `]
})
export class UserOrdersComponent implements OnInit, OnDestroy {
  private readonly pageTitle = inject(PageTitleService);
  private readonly adminService = inject(AdminService);
  private readonly route = inject(ActivatedRoute);

  user = signal<UserAdminView | null>(null);
  orders = signal<AdminOrderView[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  expandedId = signal<number | null>(null);

  ngOnInit(): void {
    void this.load();
  }

  ngOnDestroy(): void {
    this.pageTitle.override.set(null);
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    const id = Number(this.route.snapshot.params['id']);
    if (isNaN(id)) {
      this.error.set('ID invalide');
      this.loading.set(false);
      return;
    }
    try {
      const [userRes, ordersRes] = await Promise.all([
        this.adminService.getUserById(id).toPromise(),
        this.adminService.getOrdersByUser(id).toPromise()
      ]);
      this.user.set(userRes ?? null);
      // topbar : « Commandes de <email> » au lieu de « Commandes »
      if (userRes?.email) {
        this.pageTitle.override.set({ key: 'admin.orders_of', params: { name: userRes.email } });
      }
      // L'API renvoie une page { content: [...] }
      const list: AdminOrderView[] = Array.isArray(ordersRes)
        ? ordersRes
        : (ordersRes as unknown as { content?: AdminOrderView[] })?.content ?? [];
      this.orders.set(list);
    } catch (err) {
      console.error('Error loading user orders:', err);
      this.error.set('Erreur de chargement');
    } finally {
      this.loading.set(false);
    }
  }

  toggle(orderId: number): void {
    this.expandedId.update(v => (v === orderId ? null : orderId));
  }

  userRole(u: UserAdminView): string {
    return u.role ?? u.roles?.[0] ?? 'USER';
  }

  getStatusText(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'status_pending',
      PAID: 'status_paid',
      SHIPPED: 'status_shipped',
      CANCELLED: 'status_cancelled'
    };
    return map[status] || status;
  }

  getStatusVariant(status: string): 'primary' | 'success' | 'danger' | 'warning' | 'info' {
    const map: Record<string, 'primary' | 'success' | 'danger' | 'warning' | 'info'> = {
      PENDING: 'warning',
      PAID: 'success',
      SHIPPED: 'info',
      CANCELLED: 'danger'
    };
    return map[status] || 'primary';
  }

  itemQty(item: { quantity?: number }): number {
    return item.quantity ?? 1;
  }

  formatPrice(prix: number | undefined): string {
    return `${(prix ?? 0).toFixed(2).replace('.', ',')} €`;
  }

  initial(email: string): string {
    return email ? email.charAt(0).toUpperCase() : '?';
  }

  avatarColor(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360}, 65%, 45%)`;
  }
}
