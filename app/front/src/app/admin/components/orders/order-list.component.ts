import { Component, inject, signal, OnInit, ViewChild, TemplateRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminOrderView } from '../../admin.service';
import { DataTableComponent, DataTableColumn, SortDirection } from '../shared/data-table.component';
import { ModalComponent } from '../shared/modal.component';
import { BadgeComponent } from '../shared/badge.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { ToastService } from '../shared/toast.service';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    FormsModule,
    DataTableComponent,
    ModalComponent,
    BadgeComponent,
    SkeletonLoaderComponent
  ],
  template: `
    <div class="order-list">
      <!-- En-tête -->
      <div class="order-list-header">
        <div class="header-content">
          <h1>{{ 'admin.orders' | translate }}</h1>
          <p class="header-subtitle">{{ 'admin.manage_orders' | translate }}</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" (click)="exportCsv()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            <span>{{ 'admin.export' | translate }}</span>
          </button>
        </div>
      </div>

      <!-- Filtres -->
      <div class="filters-panel">
        <div class="filter-group">
          <label for="statusFilter">{{ 'admin.status' | translate }}</label>
          <select id="statusFilter" [(ngModel)]="statusFilter" (change)="applyFilters()">
            <option value="">{{ 'admin.all' | translate }}</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="SHIPPED">Shipped</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        
        <div class="filter-group">
          <label for="searchFilter">{{ 'admin.search' | translate }}</label>
          <input 
            type="text" 
            id="searchFilter" 
            [(ngModel)]="searchQuery"
            [placeholder]="'admin.search_orders' | translate"
            (ngModelChange)="debounceSearch()"
          />
        </div>
        
        <div class="filter-group date-range">
          <label>{{ 'admin.date_range' | translate }}</label>
          <div class="date-inputs">
            <input 
              type="date" 
              [(ngModel)]="dateFrom"
              (change)="applyFilters()"
              [placeholder]="'admin.from' | translate"
            />
            <span>{{ 'admin.to' | translate }}</span>
            <input 
              type="date" 
              [(ngModel)]="dateTo"
              (change)="applyFilters()"
              [placeholder]="'admin.to' | translate"
            />
          </div>
        </div>
      </div>

      <!-- Tableau des commandes -->
      <div class="orders-table">
        @if (loading()) {
          <app-skeleton-loader type="custom" height="400px" />
        } @else {
          <app-data-table
            [data]="orders()"
            [columns]="orderColumns"
            [pageSize]="10"
            [showSearch]="false"
            [showPagination]="true"
            [sortable]="true"
            [trackByKey]="'id'"
            (sortChange)="onSortChange($event)"
            (pageChange)="onPageChange($event)"
          >
            <!-- Status badge template -->
            <ng-template #statusTemplate let-order>
              <app-badge [variant]="getStatusVariant(order.status)" [rounded]="true">
                {{ getStatusText(order.status) | translate }}
              </app-badge>
            </ng-template>
            
            <!-- Action buttons template -->
            <ng-template #actionButtonsTemplate let-order>
              <button class="btn-icon" (click)="showOrderDetail(order.id)" [attr.title]="'admin.view_details' | translate">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="12" x2="12" y2="16"/>
                  <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
              </button>
            </ng-template>
          </app-data-table>
        }
      </div>

      <!-- Modal de détail de commande -->
      @if (showOrderDetailModal()) {
        <app-modal 
          [title]="'admin.order_details' | translate"
          [open]="showOrderDetailModal()"
          (close)="closeOrderDetailModal()"
          [size]="'lg'"
        >
          @if (selectedOrder()) {
            <div class="order-detail-content">
              <div class="order-detail-header">
                <div class="order-id">
                  <span class="label">{{ 'admin.order_id' | translate }}</span>
                  <span class="value">#{{ selectedOrder()?.id }}</span>
                </div>
                <app-badge [variant]="getStatusVariant(selectedOrder()!.status)" [rounded]="true">
                  {{ getStatusText(selectedOrder()!.status) }}
                </app-badge>
              </div>

              <div class="order-detail-grid">
                <div class="detail-section">
                  <h3>{{ 'admin.customer' | translate }}</h3>
                  <div class="detail-item">
                    <span class="label">{{ 'admin.email' | translate }}</span>
                    <span class="value">{{ selectedOrder()?.userEmail }}</span>
                  </div>
                </div>

                <div class="detail-section">
                  <h3>{{ 'admin.order_info' | translate }}</h3>
                  <div class="detail-item">
                    <span class="label">{{ 'admin.date' | translate }}</span>
                    <span class="value">{{ formatDate(selectedOrder()!.createdAt) }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="label">{{ 'admin.total' | translate }}</span>
                    <span class="value">{{ selectedOrder()!.total.toFixed(2) }} {{ getCurrency() }}</span>
                  </div>
                </div>
              </div>

              <div class="order-items">
                <h3>{{ 'admin.items' | translate }}</h3>
                <div class="items-list">
                  @for (item of selectedOrder()!.items; track item.id) {
                    <div class="item-row">
                      <div class="item-info">
                        <span class="item-name">{{ item.packName }}</span>
                        <span class="item-slug">{{ item.packSlug }}</span>
                      </div>
                      <div class="item-quantity">{{ item.quantity }}</div>
                      <div class="item-price">{{ item.prix.toFixed(2) }} {{ getCurrency() }}</div>
                      <div class="item-total">{{ (item.prix * item.quantity).toFixed(2) }} {{ getCurrency() }}</div>
                    </div>
                  }
                </div>
                <div class="order-summary">
                  <span class="summary-label">{{ 'admin.subtotal' | translate }}</span>
                  <span class="summary-value">{{ selectedOrder()!.total.toFixed(2) }} {{ getCurrency() }}</span>
                </div>
              </div>
            </div>
          } @else {
            <p>{{ 'admin.loading' | translate }}</p>
          }
        </app-modal>
      }

      <!-- Toast pour les notifications -->
      <div class="toast-container" #toastContainer></div>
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
    
    .filters-panel {
      display: flex;
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
      align-items: flex-end;
    }
    
    .filter-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }
    
    .filter-group label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
    }
    
    .filter-group select,
    .filter-group input[type="text"],
    .filter-group input[type="date"] {
      padding: var(--space-sm) var(--space-md);
      border: 1px solid var(--border-light);
      background: var(--surface);
      color: var(--text-primary);
      border-radius: var(--radius);
      font-size: var(--font-size-sm);
      min-width: 200px;
    }
    
    .filter-group select:focus,
    .filter-group input:focus {
      outline: none;
      border-color: var(--accent-500);
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
    }
    
    .date-range {
      flex: 2;
    }
    
    .date-inputs {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }
    
    .date-inputs input[type="date"] {
      flex: 1;
    }
    
    .orders-table {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      overflow: hidden;
    }
    
    /* Modal content */
    .order-detail-content {
      padding: 0;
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
      padding: var(--space-lg);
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
    
    .item-row {
      display: grid;
      grid-template-columns: 1fr 80px 120px 120px;
      gap: var(--space-md);
      padding: var(--space-md);
      border-bottom: 1px solid var(--border-light);
      align-items: center;
    }
    
    .item-row:last-child {
      border-bottom: none;
    }
    
    .item-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }
    
    .item-name {
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }
    
    .item-slug {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }
    
    .item-quantity,
    .item-price,
    .item-total {
      text-align: center;
      font-size: var(--font-size-sm);
      color: var(--text-primary);
    }
    
    .item-total {
      font-weight: var(--font-weight-semibold);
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
      
      .filter-group {
        flex: 1;
      }
    }
    
    @media (max-width: 768px) {
      .order-list-header {
        flex-direction: column;
        align-items: stretch;
      }
      
      .header-actions {
        display: flex;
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
        gap: var(--space-sm);
        text-align: left;
      }
      
      .item-row > div:nth-child(2),
      .item-row > div:nth-child(3),
      .item-row > div:nth-child(4) {
        padding-left: var(--space-md);
      }
      
      .item-row > div:nth-child(2)::before {
        content: 'Quantity: ';
        color: var(--text-secondary);
      }
      
      .item-row > div:nth-child(3)::before {
        content: 'Price: ';
        color: var(--text-secondary);
      }
      
      .item-row > div:nth-child(4)::before {
        content: 'Total: ';
        color: var(--text-secondary);
      }
    }
  `],
  providers: [ToastService]
})
export class OrderListComponent implements OnInit, AfterViewInit {
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  
  @ViewChild('statusTemplate', { static: false }) statusTemplate!: TemplateRef<any>;
  @ViewChild('actionButtonsTemplate', { static: false }) actionButtonsTemplate!: TemplateRef<any>;
  
  orders = signal<AdminOrderView[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  
  orderColumns: DataTableColumn<AdminOrderView>[] = [];
  
  // Filtres
  statusFilter = '';
  searchQuery = '';
  dateFrom = '';
  dateTo = '';
  
  // Modal
  showOrderDetailModal = signal(false);
  selectedOrder = signal<AdminOrderView | null>(null);
  
  // Tri et pagination
  sortKey = '';
  sortDirection: 'asc' | 'desc' | null = null;
  currentPage = 1;
  pageSize = 10;

  // Timeout de recherche
  private searchTimeout: any;

  async ngOnInit(): Promise<void> {
    await this.loadOrders();
  }
  
  ngAfterViewInit(): void {
    this.orderColumns = [
      {
        key: 'id',
        header: 'admin.orders.id',
        sortable: true,
        width: '80px',
        align: 'center'
      },
      {
        key: 'userEmail',
        header: 'admin.orders.client',
        sortable: true
      },
      {
        key: 'createdAt',
        header: 'admin.orders.date',
        sortable: true,
        width: '180px',
        cell: (order) => this.formatDate(order.createdAt)
      },
      {
        key: 'status',
        header: 'admin.orders.status',
        sortable: true,
        width: '150px',
        cellTemplate: this.statusTemplate
      },
      {
        key: 'total',
        header: 'admin.orders.total',
        sortable: true,
        width: '120px',
        align: 'right',
        cell: (order) => `${order.total.toFixed(2)} ${this.getCurrency()}`
      },
      {
        key: 'items',
        header: 'admin.orders.items',
        sortable: false,
        width: '80px',
        align: 'center',
        cell: (order) => String(order.items.length)
      },
      {
        key: 'actions',
        header: 'admin.actions',
        sortable: false,
        width: '100px',
        align: 'center',
        cellTemplate: this.actionButtonsTemplate
      }
    ];
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    
    try {
      const orders = await this.adminService.adminOrders().toPromise();
      this.orders.set(orders || []);
    } catch (err: any) {
      this.error.set('Failed to load orders');
      console.error('Error loading orders:', err);
    } finally {
      this.loading.set(false);
    }
  }

  debounceSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.applyFilters();
    }, 300);
  }

  applyFilters(): void {
    this.currentPage = 1;
    // Pour l'instant, on recharge toutes les commandes
    // L'implémentation complète avec filtres côté back viendra plus tard
    this.loadOrders();
  }

  onSortChange(sort: SortDirection): void {
    this.sortKey = sort.key;
    this.sortDirection = sort.direction;
    // Appliquer le tri localement
    this.sortOrders();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
  }

  private sortOrders(): void {
    const data = this.orders();
    if (!this.sortKey || this.sortDirection === null) {
      this.orders.set(data);
      return;
    }
    
    const sorted = [...data].sort((a, b) => {
      const aVal = (a as any)[this.sortKey];
      const bVal = (b as any)[this.sortKey];
      
      if (aVal === bVal) return 0;
      if (aVal == null) return this.sortDirection === 'asc' ? -1 : 1;
      if (bVal == null) return this.sortDirection === 'asc' ? 1 : -1;
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return this.sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      return this.sortDirection === 'asc' 
        ? aStr.localeCompare(bStr) 
        : bStr.localeCompare(aStr);
    });
    
    this.orders.set(sorted);
  }

  showOrderDetail(orderId: number): void {
    const order = this.orders().find(o => o.id === orderId);
    if (order) {
      this.selectedOrder.set(order);
      this.showOrderDetailModal.set(true);
    }
  }

  closeOrderDetailModal(): void {
    this.showOrderDetailModal.set(false);
    this.selectedOrder.set(null);
  }

  async exportCsv(): Promise<void> {
    try {
      const blob = await this.adminService.exportOrders().toPromise();
      if (blob) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `orders_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.toastService.showSuccess('admin.export_success');
      }
    } catch (err: any) {
      this.toastService.showError('admin.export_error');
      console.error('Error exporting orders:', err);
    }
  }

  getStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      'PENDING': 'Pending',
      'PAID': 'Paid',
      'SHIPPED': 'Shipped',
      'CANCELLED': 'Cancelled'
    };
    return statusMap[status] || status;
  }

  getStatusVariant(status: string): 'primary' | 'success' | 'danger' | 'warning' | 'info' {
    const variantMap: Record<string, 'primary' | 'success' | 'danger' | 'warning' | 'info'> = {
      'PENDING': 'warning',
      'PAID': 'success',
      'SHIPPED': 'info',
      'CANCELLED': 'danger'
    };
    return variantMap[status] || 'primary';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('fr-FR', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  }

  getCurrency(): string {
    return 'TND';
  }


}
