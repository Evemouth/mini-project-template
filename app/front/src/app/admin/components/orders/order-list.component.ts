import { Component, inject, signal, computed, OnInit, AfterViewInit, ViewChild, TemplateRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService, AdminOrderView, UserAdminView } from '../../admin.service';
import { DataTableComponent, DataTableColumn, SortDirection } from '../shared/data-table.component';
import { ModalComponent } from '../shared/modal.component';
import { BadgeComponent } from '../shared/badge.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { ToastService } from '../shared/toast.service';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    FormsModule,
    RouterLink,
    DataTableComponent,
    ModalComponent,
    BadgeComponent,
    SkeletonLoaderComponent,
    FormatDatePipe
  ],
  template: `
    <div class="order-list">
      <!-- En-tête -->
      <div class="order-list-header">
        <div class="header-content">
          <h1>{{ 'admin.nav.orders' | translate }}</h1>
          <p class="header-subtitle">{{ 'admin.track_orders' | translate }}</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="exportCsv()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            <span>{{ 'admin.export_csv' | translate }}</span>
          </button>
        </div>
      </div>

      <!-- Filtres -->
      <div class="filters-panel">
        <div class="filter-group search-group">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            [ngModel]="searchQuery()"
            [placeholder]="'admin.search_orders' | translate"
            (ngModelChange)="searchQuery.set($event); debounceSearch()"
          />
        </div>

        <div class="filter-group">
          <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); applyFilters()" [attr.aria-label]="'admin.status' | translate">
            <option value="">{{ 'admin.all' | translate }}</option>
            <option value="PAID">{{ 'status_paid' | translate }}</option>
            <option value="PENDING">{{ 'status_pending' | translate }}</option>
            <option value="SHIPPED">{{ 'status_shipped' | translate }}</option>
            <option value="CANCELLED">{{ 'status_cancelled' | translate }}</option>
          </select>
        </div>

        <div class="filter-group date-range">
          <div class="date-inputs">
            <input type="date" lang="fr" [attr.lang]="currentLang()" [ngModel]="dateFrom()" (ngModelChange)="dateFrom.set($event); applyFilters()" [attr.aria-label]="'admin.from' | translate" />
            <span>{{ 'admin.to' | translate }}</span>
            <input type="date" lang="fr" [attr.lang]="currentLang()" [ngModel]="dateTo()" (ngModelChange)="dateTo.set($event); applyFilters()" [attr.aria-label]="'admin.to' | translate" />
          </div>
        </div>

        <div class="filter-group">
          <select [ngModel]="sortPreset" (ngModelChange)="sortPreset = $event; onSortPresetChange()" [attr.aria-label]="'admin.sort_recent' | translate">
            <option value="recent">{{ 'admin.sort_recent' | translate }}</option>
            <option value="oldest">{{ 'admin.sort_oldest' | translate }}</option>
            <option value="total_desc">{{ 'admin.sort_total_desc' | translate }}</option>
            <option value="total_asc">{{ 'admin.sort_total_asc' | translate }}</option>
            <option value="id_asc">{{ 'admin.sort_id_asc' | translate }}</option>
          </select>
        </div>

        @if (hasActiveFilters()) {
          <button class="btn btn-secondary btn-reset" (click)="resetFilters()">
            {{ 'admin.reset' | translate }}
          </button>
        }
      </div>

      <!-- Templates de cellules (hors @if pour que ViewChild les trouve toujours) -->
      <ng-template #clientTemplate let-order>
        <a class="client-cell" [routerLink]="userOrdersLink(order.userEmail)" (click)="$event.stopPropagation()">
          <span class="avatar" [style.background]="avatarColor(order.userEmail)">{{ initial(order.userEmail) }}</span>
          <span class="client-email">{{ order.userEmail }}</span>
        </a>
      </ng-template>

      <ng-template #dateTemplate let-order>
        <span class="date-cell" [title]="order.createdAt | formatDate:'full'">
          <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          {{ order.createdAt | formatDate }}
        </span>
      </ng-template>

      <ng-template #statusTemplate let-order>
        <app-badge [variant]="getStatusVariant(order.status)" [rounded]="true">
          {{ getStatusText(order.status) | translate }}
        </app-badge>
      </ng-template>

      <ng-template #actionsTemplate let-order>
        <button
          class="btn-icon"
          (click)="$event.stopPropagation(); openDetail(order)"
          [attr.title]="'admin.view' | translate"
          [attr.aria-label]="'admin.view' | translate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      </ng-template>

      <!-- Tableau des commandes -->
      <div class="orders-table">
        @if (loading()) {
          <app-skeleton-loader type="custom" height="400px" />
        } @else {
          <app-data-table
            [data]="filteredOrders()"
            [columns]="orderColumns"
            [pageSize]="10"
            [showSearch]="false"
            [showPagination]="true"
            [sortable]="true"
            [trackByKey]="'id'"
            (sortChange)="onSortChange($event)"
            (rowClick)="openDetail($event)"
          ></app-data-table>
        }
      </div>

      <!-- Modal de détail de commande -->
      @if (showDetailModal()) {
        <app-modal
          [title]="'admin.order_details' | translate"
          [open]="showDetailModal()"
          (closeEvent)="closeDetail()"
          (cancelEvent)="closeDetail()"
          [cancelText]="'admin.close' | translate"
          [size]="'lg'"
        >
          @if (selectedOrder(); as order) {
            <div class="order-detail-content">
              <div class="order-detail-header">
                <div class="order-id">
                  <span class="label">{{ 'admin.order_number' | translate }}</span>
                  <span class="value">#{{ order.id }}</span>
                </div>
                <app-badge [variant]="getStatusVariant(order.status)" [rounded]="true">
                  {{ getStatusText(order.status) | translate }}
                </app-badge>
              </div>

              <div class="order-detail-grid">
                <div class="detail-section">
                  <h3>{{ 'admin.customer' | translate }}</h3>
                  <a class="client-cell detail-client" [routerLink]="userOrdersLink(order.userEmail)" (click)="closeDetail()">
                    <span class="avatar" [style.background]="avatarColor(order.userEmail)">{{ initial(order.userEmail) }}</span>
                    <span class="client-email">{{ order.userEmail }}</span>
                  </a>
                </div>

                <div class="detail-section">
                  <h3>{{ 'admin.order_info' | translate }}</h3>
                  <div class="detail-item">
                    <span class="label">{{ 'admin.date' | translate }}</span>
                    <span class="value">{{ order.createdAt | formatDate:'full' }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="label">{{ 'admin.total' | translate }}</span>
                    <span class="value">{{ formatPrice(order.total) }}</span>
                  </div>
                </div>
              </div>

              <div class="order-items">
                <h3>{{ 'admin.purchased_packs' | translate }}</h3>
                <div class="items-list">
                  @for (item of order.items; track item.id) {
                    <div class="item-row">
                      <div class="item-info">
                        <span class="item-name" [title]="item.packName">{{ item.packName }}</span>
                        <span class="item-slug">{{ item.packSlug }}</span>
                      </div>
                      <div class="item-qty-price">{{ itemQty(item) }} × {{ formatPrice(item.prix) }}</div>
                      <div class="item-total">{{ formatPrice(item.prix * itemQty(item)) }}</div>
                    </div>
                  }
                </div>
                <div class="order-summary">
                  <span class="summary-label">{{ 'admin.total' | translate }}</span>
                  <span class="summary-value">{{ formatPrice(order.total) }}</span>
                </div>
              </div>
            </div>
          }
        </app-modal>
      }

      <!-- Toast container -->
      <div class="toast-container"></div>
    </div>
  `,
  styles: [`
    .order-list {
      padding: var(--space-lg);
      max-width: 1400px;
      margin: 0 auto;
    }

    .order-list-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: var(--space-xl);
      gap: var(--space-lg);
    }

    .header-content h1 {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0 0 var(--space-xs);
    }

    .header-subtitle {
      color: var(--text-secondary);
      margin: 0;
    }

    .header-actions {
      display: flex;
      gap: var(--space-sm);
      align-items: center;
    }

    .header-actions .btn svg {
      width: 18px;
      height: 18px;
    }

    .filters-panel {
      display: flex;
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
      align-items: center;
    }

    .filter-group {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-md);
    }

    .search-group {
      flex: 2;
      min-width: 240px;
    }

    .search-group svg {
      width: 18px;
      height: 18px;
      color: var(--text-secondary);
      flex-shrink: 0;
    }

    .search-group input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs);
    }

    .search-group input:focus {
      outline: none;
    }

    .filter-group select,
    .filter-group input[type="date"] {
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs);
    }

    .filter-group select:focus,
    .filter-group input:focus {
      outline: none;
    }

    .date-range {
      flex: 0 0 auto;
    }

    .date-inputs {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }

    .date-inputs input[type="date"] {
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-sm);
      background: var(--surface);
    }

    .btn-reset {
      white-space: nowrap;
    }

    .orders-table {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      overflow: hidden;
    }

    /* Cellule client : avatar à initiale + email cliquable */
    .client-cell {
      display: inline-flex;
      align-items: center;
      gap: var(--space-sm);
      text-decoration: none;
      color: var(--text-primary);
      border-radius: var(--radius);
      padding: 2px var(--space-xs) 2px 2px;
    }

    .client-cell:hover .client-email {
      color: var(--accent-500);
      text-decoration: underline;
    }

    .avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-sm);
      flex-shrink: 0;
    }

    .client-email {
      font-size: var(--font-size-sm);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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

    /* Badges de statut : pastille ronde devant le texte */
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

    .btn-icon {
      width: 36px;
      height: 36px;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .btn-icon svg {
      width: 18px;
      height: 18px;
    }

    /* Lignes du tableau : fondu décalé + survol (désactivé si prefers-reduced-motion) */
    @media (prefers-reduced-motion: no-preference) {
      app-data-table ::ng-deep .data-table-row {
        animation: rowIn 0.4s ease backwards;
      }
      app-data-table ::ng-deep .data-table-row:nth-child(2) { animation-delay: 50ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(3) { animation-delay: 100ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(4) { animation-delay: 150ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(5) { animation-delay: 200ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(6) { animation-delay: 250ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(7) { animation-delay: 300ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(8) { animation-delay: 350ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(9) { animation-delay: 400ms; }
      app-data-table ::ng-deep .data-table-row:nth-child(10) { animation-delay: 450ms; }
      app-data-table ::ng-deep .data-table-row:hover {
        cursor: pointer;
      }
      app-modal ::ng-deep .modal {
        animation: zoomIn 0.25s ease backwards;
      }
    }

    @keyframes rowIn {
      from { opacity: 0; transform: translateY(6px); }
    }

    @keyframes zoomIn {
      from { opacity: 0; transform: scale(0.95); }
    }

    /* Modal content */
    .order-detail-content {
      padding: 0;
    }

    /* Pop-up : 560px min, contenu scrollable, footer (Fermer) toujours visible */
    app-modal ::ng-deep .modal {
      min-width: 560px;
      max-height: 85vh;
    }
    app-modal ::ng-deep .modal-content {
      min-height: 0;
      flex: 1 1 auto;
      overflow-y: auto;
    }
    app-modal ::ng-deep .modal-header,
    app-modal ::ng-deep .modal-actions {
      flex: 0 0 auto;
    }

    .order-detail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-lg);
      border-bottom: 1px solid var(--border-light);
      margin-bottom: var(--space-lg);
    }

    .order-id .label {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .order-id .value {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin-left: var(--space-sm);
    }

    .order-detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: var(--space-lg);
      padding: 0 var(--space-lg) var(--space-lg);
      border-bottom: 1px solid var(--border-light);
      margin-bottom: var(--space-lg);
    }

    .detail-section {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }

    .detail-section h3 {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .detail-item {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      padding: var(--space-md);
      background: var(--bg-tertiary);
      border-radius: var(--radius);
    }

    .detail-item .label {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .detail-item .value {
      font-size: var(--font-size-md);
      color: var(--text-primary);
    }

    .order-items {
      padding: 0 var(--space-lg) var(--space-lg);
    }

    .order-items h3 {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-md);
    }

    .items-list {
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      overflow: hidden;
      margin-bottom: var(--space-md);
    }

    /* Ligne de pack en flex : nom+slug à gauche, qtés/prix à droite sans coupure */
    .item-row {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-md);
      border-bottom: 1px solid var(--border-light);
    }

    .item-row:last-child {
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
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-slug {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-qty-price {
      margin-left: auto;
      white-space: nowrap;
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }

    .item-total {
      white-space: nowrap;
      min-width: 90px;
      text-align: right;
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-sm);
      color: var(--text-primary);
    }

    .order-summary {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: var(--space-lg);
      padding: var(--space-md);
      background: var(--bg-tertiary);
      border-radius: var(--radius);
    }

    .summary-label {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .summary-value {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--success-500);
    }

    /* Responsive */
    @media (max-width: 1024px) {
      .filters-panel {
        flex-direction: column;
        align-items: stretch;
      }

      .search-group {
        flex: none;
      }
    }

    @media (max-width: 768px) {
      .order-list-header {
        flex-direction: column;
        align-items: stretch;
      }

      .header-actions {
        justify-content: flex-start;
      }

      .order-detail-header {
        flex-direction: column;
        gap: var(--space-md);
        align-items: flex-start;
      }

      .order-detail-grid {
        grid-template-columns: 1fr;
      }

      .item-row {
        grid-template-columns: 1fr;
        gap: var(--space-xs);
      }

      .item-total {
        text-align: left;
      }
    }
  `],
  providers: [ToastService]
})
export class OrderListComponent implements OnInit, AfterViewInit {
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  private readonly translate = inject(TranslateService);

  @ViewChild('clientTemplate', { static: false }) clientTemplate!: TemplateRef<unknown>;
  @ViewChild('dateTemplate', { static: false }) dateTemplate!: TemplateRef<unknown>;
  @ViewChild('statusTemplate', { static: false }) statusTemplate!: TemplateRef<unknown>;
  @ViewChild('actionsTemplate', { static: false }) actionsTemplate!: TemplateRef<unknown>;

  orders = signal<AdminOrderView[]>([]);
  filteredOrders = signal<AdminOrderView[]>([]);
  usersByEmail = signal<Record<string, number>>({});
  loading = signal(true);

  orderColumns: DataTableColumn<AdminOrderView>[] = [];

  // Filtres
  searchQuery = signal('');
  statusFilter = signal('');
  dateFrom = signal('');
  dateTo = signal('');
  sortPreset = 'recent';
  sortKey = 'createdAt';
  sortDir: 'asc' | 'desc' = 'desc';

  // Modal
  showDetailModal = signal(false);
  selectedOrder = signal<AdminOrderView | null>(null);

  private searchTimeout: ReturnType<typeof setTimeout> | undefined;

  hasActiveFilters = computed(() =>
    !!this.searchQuery().trim() || !!this.statusFilter() || !!this.dateFrom() || !!this.dateTo()
  );

  /** Langue courante (pour le format d'affichage des champs date : jj/mm/aaaa, etc.) */
  currentLang = signal<string>(this.readStoredLang());

  private readStoredLang(): string {
    try {
      return localStorage.getItem('app_language') || this.translate.currentLang || 'fr';
    } catch {
      return 'fr';
    }
  }

  async ngOnInit(): Promise<void> {
    this.translate.onLangChange.subscribe(e => this.currentLang.set(e.lang));
    await this.loadOrders();
    void this.loadUsers();
  }

  ngAfterViewInit(): void {
    this.orderColumns = [
      {
        key: 'id',
        header: 'admin.order_number',
        sortable: true,
        width: '80px',
        align: 'center',
        cell: (order) => `#${order.id}`
      },
      {
        key: 'userEmail',
        header: 'admin.orders.client',
        sortable: true,
        cellTemplate: this.clientTemplate
      },
      {
        key: 'createdAt',
        header: 'admin.orders.date',
        sortable: true,
        width: '190px',
        cellTemplate: this.dateTemplate
      },
      {
        key: 'items',
        header: 'admin.orders.items',
        sortable: false,
        width: '90px',
        align: 'center',
        cell: (order) => String(order.items?.length ?? 0)
      },
      {
        key: 'total',
        header: 'admin.orders.total',
        sortable: true,
        width: '130px',
        align: 'right',
        cell: (order) => this.formatPrice(order.total)
      },
      {
        key: 'status',
        header: 'admin.orders.status',
        sortable: true,
        width: '150px',
        align: 'center',
        cellTemplate: this.statusTemplate
      },
      {
        key: 'actions',
        header: 'admin.actions',
        sortable: false,
        width: '90px',
        align: 'center',
        cellTemplate: this.actionsTemplate
      }
    ];
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    try {
      const orders = await this.adminService.adminOrders().toPromise();
      this.orders.set(orders || []);
      this.applyFilters();
    } catch (err) {
      console.error('Error loading orders:', err);
      this.toastService.showError(this.translate.instant('admin.load_error'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Map email -> userId pour le lien vers /admin/users/:id/orders */
  async loadUsers(): Promise<void> {
    try {
      const res = await this.adminService.getAllUsersAdmin().toPromise();
      // L'API renvoie une page { content: [...] }
      const users: UserAdminView[] = Array.isArray(res) ? res : (res as unknown as { content: UserAdminView[] })?.content ?? [];
      const map: Record<string, number> = {};
      for (const u of users) map[u.email] = u.id;
      this.usersByEmail.set(map);
    } catch (err) {
      console.error('Error loading users:', err);
    }
  }

  userOrdersLink(email: string): string[] {
    const id = this.usersByEmail()[email];
    return id ? ['/admin/users', String(id), 'orders'] : ['/admin/users'];
  }

  debounceSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.applyFilters(), 300);
  }

  onSortPresetChange(): void {
    switch (this.sortPreset) {
      case 'oldest': this.sortKey = 'createdAt'; this.sortDir = 'asc'; break;
      case 'total_desc': this.sortKey = 'total'; this.sortDir = 'desc'; break;
      case 'total_asc': this.sortKey = 'total'; this.sortDir = 'asc'; break;
      case 'id_asc': this.sortKey = 'id'; this.sortDir = 'asc'; break;
      case 'recent':
      default: this.sortKey = 'createdAt'; this.sortDir = 'desc'; break;
    }
    this.applyFilters();
  }

  onSortChange(sort: SortDirection): void {
    if (sort.direction) {
      this.sortKey = sort.key;
      this.sortDir = sort.direction;
      this.applyFilters();
    }
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.sortPreset = 'recent';
    this.sortKey = 'createdAt';
    this.sortDir = 'desc';
    this.applyFilters();
  }

  applyFilters(): void {
    let result = [...this.orders()];

    // Recherche : email du client ou n° de commande
    const query = this.searchQuery().trim().toLowerCase();
    if (query) {
      result = result.filter(o =>
        o.userEmail.toLowerCase().includes(query) ||
        String(o.id).includes(query.replace(/^#/, ''))
      );
    }

    // Statut
    if (this.statusFilter()) {
      result = result.filter(o => o.status === this.statusFilter());
    }

    // Plage de dates (créées entre dateFrom et dateTo, inclus)
    if (this.dateFrom()) {
      const from = new Date(this.dateFrom() + 'T00:00:00');
      result = result.filter(o => new Date(o.createdAt) >= from);
    }
    if (this.dateTo()) {
      const to = new Date(this.dateTo() + 'T23:59:59');
      result = result.filter(o => new Date(o.createdAt) <= to);
    }

    // Tri
    const dir = this.sortDir === 'asc' ? 1 : -1;
    const key = this.sortKey;
    result.sort((a, b) => {
      const va = (a as unknown as Record<string, unknown>)[key];
      const vb = (b as unknown as Record<string, unknown>)[key];
      if (va === vb) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      if (key === 'createdAt') {
        return (new Date(va as string).getTime() - new Date(vb as string).getTime()) * dir;
      }
      return String(va).toLowerCase().localeCompare(String(vb).toLowerCase()) * dir;
    });

    this.filteredOrders.set(result);
  }

  // ============ Pop-up de détail ============

  openDetail(order: AdminOrderView): void {
    this.selectedOrder.set(order);
    this.showDetailModal.set(true);
  }

  closeDetail(): void {
    this.showDetailModal.set(false);
    this.selectedOrder.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.showDetailModal()) {
      this.closeDetail();
    }
  }

  // ============ Export CSV (commandes filtrées) ============

  exportCsv(): void {
    try {
      const header = ['N°', 'Client', 'Date', 'Statut', 'Total'];
      const rows = this.filteredOrders().map(o => [
        `#${o.id}`,
        o.userEmail,
        new Date(o.createdAt).toISOString(),
        this.translate.instant(this.getStatusText(o.status)),
        `${o.total.toFixed(2).replace('.', ',')} €`
      ]);
      const csv = '﻿' + [header, ...rows]
        .map(r => r.map(f => `"${String(f).replace(/"/g, '""')}"`).join(';'))
        .join('\r\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `commandes_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      this.toastService.showSuccess(this.translate.instant('admin.export_success'));
    } catch (err) {
      console.error('Error exporting orders:', err);
      this.toastService.showError(this.translate.instant('admin.export_error'));
    }
  }

  // ============ Utilitaires ============

  getStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      PENDING: 'status_pending',
      PAID: 'status_paid',
      SHIPPED: 'status_shipped',
      CANCELLED: 'status_cancelled'
    };
    return statusMap[status] || status;
  }

  getStatusVariant(status: string): 'primary' | 'success' | 'danger' | 'warning' | 'info' {
    const variantMap: Record<string, 'primary' | 'success' | 'danger' | 'warning' | 'info'> = {
      PENDING: 'warning',
      PAID: 'success',
      SHIPPED: 'info',
      CANCELLED: 'danger'
    };
    return variantMap[status] || 'primary';
  }

  /** "12,00 €" */
  formatPrice(prix: number): string {
    return `${(prix ?? 0).toFixed(2).replace('.', ',')} €`;
  }

  initial(email: string): string {
    return email ? email.charAt(0).toUpperCase() : '?';
  }

  /** Le back ne renvoie pas la quantité sur les items : 1 par défaut */
  itemQty(item: { quantity?: number }): number {
    return item.quantity ?? 1;
  }

  /** Couleur d'avatar dérivée de l'email (hash -> HSL) */
  avatarColor(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  getCurrency(): string {
    return '€';
  }
}
