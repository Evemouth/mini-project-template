import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AdminService, AdminOrderView } from '../../admin.service';
import { DataTableComponent, DataTableColumn } from '../shared/data-table.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { BadgeComponent } from '../shared/badge.component';
import { AnimatedCounterComponent } from '../shared/animated-counter.component';

@Component({
  selector: 'app-user-orders',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    DataTableComponent,
    SkeletonLoaderComponent,
    BadgeComponent,
    AnimatedCounterComponent
  ],
  template: `
    <div class="user-orders">
      <!-- En-tête -->
      <div class="user-orders-header">
        <button class="btn btn-secondary" [routerLink]="['/admin/users', userId()]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12,19 5,12 12,5"/>
          </svg>
          <span>{{ 'admin.back' | translate }}</span>
        </button>
        
        <h1>{{ userEmail() ? userEmail() : ('admin.orders' | translate) }}</h1>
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
          <button class="btn btn-primary" (click)="loadOrders()">{{ 'admin.retry' | translate }}</button>
        </div>
      } @else {
        <!-- Statistiques -->
        <div class="orders-stats">
          <div class="stat-card">
            <div class="stat-label">{{ 'admin.total_orders' | translate }}</div>
            <app-animated-counter [value]="orders().length" [duration]="500" class="stat-value" />
          </div>
          <div class="stat-card">
            <div class="stat-label">{{ 'admin.total_spent' | translate }}</div>
            <app-animated-counter [value]="totalSpent()" [duration]="500" class="stat-value" />
            <span class="stat-unit">{{ 'catalog.currency' | translate }}</span>
          </div>
        </div>

        <!-- Tableau des commandes -->
        <div class="orders-table">
          <app-data-table
            [data]="orders()"
            [columns]="orderColumns"
            [pageSize]="10"
            [showSearch]="true"
            [searchPlaceholder]="'admin.search_orders'"
            [trackByKey]="'id'"
          />
        </div>
      }
    </div>
  `,
  styles: [`
    .user-orders {
      padding: var(--space-lg);
      max-width: 1400px;
      margin: 0 auto;
    }
    
    .user-orders-header {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
    }
    
    .user-orders-header h1 {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0;
    }
    
    .orders-stats {
      display: flex;
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
    }
    
    .stat-card {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      padding: var(--space-lg);
      text-align: center;
      min-width: 200px;
      flex: 1;
    }
    
    .stat-label {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: var(--space-sm);
    }
    
    .stat-value {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      display: inline-block;
    }
    
    .stat-unit {
      font-size: var(--font-size-lg);
      color: var(--text-secondary);
      margin-left: var(--space-xs);
    }
    
    .orders-table {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      overflow: hidden;
    }
    
    .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-xl);
      background: var(--bg-tertiary);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
    }
    
    .error-state svg {
      width: 48px;
      height: 48px;
      color: var(--danger-500);
      margin-bottom: var(--space-md);
    }
    
    .error-state p {
      color: var(--text-secondary);
      margin: 0 0 var(--space-md);
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .orders-stats {
        flex-direction: column;
      }
    }
  `]
})
export class UserOrdersComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  
  orders = signal<AdminOrderView[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  userId = signal<string>('');
  userEmail = signal<string>('');
  
  // Colonnes du tableau
  orderColumns: DataTableColumn<AdminOrderView>[] = [
    {
      key: 'id',
      header: 'admin.id',
      sortable: true,
      width: '80px',
      align: 'center'
    },
    {
      key: 'createdAt',
      header: 'admin.date',
      sortable: true,
      width: '180px',
      cell: (order) => this.formatDate(order.createdAt)
    },
    {
      key: 'status',
      header: 'admin.status',
      sortable: true,
      width: '150px',
      cell: (order) => this.getStatusBadge(order.status)
    },
    {
      key: 'total',
      header: 'admin.total',
      sortable: true,
      width: '120px',
      align: 'right',
      cell: (order) => `${order.total.toFixed(2)} ${this.getCurrency()}`
    },
    {
      key: 'items',
      header: 'admin.items',
      sortable: false,
      cell: (order) => String(order.items.length)
    }
  ];

  // Total dépensé calculé
  totalSpent = computed(() => {
    return this.orders().reduce((sum, order) => sum + order.total, 0);
  });

  ngOnInit(): void {
    this.userId.set(this.route.snapshot.params['id']);
    this.loadOrders();
    this.loadUserEmail();
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    
    const userIdNum = parseInt(this.userId(), 10);
    if (isNaN(userIdNum)) {
      this.error.set('Invalid user ID');
      this.loading.set(false);
      return;
    }
    
    try {
      const orders = await this.adminService.getOrdersByUser(userIdNum).toPromise();
      this.orders.set(orders || []);
    } catch (err: any) {
      this.error.set('Failed to load user orders');
      console.error('Error loading user orders:', err);
    } finally {
      this.loading.set(false);
    }
  }

  async loadUserEmail(): Promise<void> {
    const userIdNum = parseInt(this.userId(), 10);
    if (isNaN(userIdNum)) return;
    
    try {
      const user = await this.adminService.getUserById(userIdNum).toPromise();
      this.userEmail.set(user?.email || '');
    } catch (err: any) {
      console.error('Error loading user email:', err);
    }
  }

  getStatusBadge(status: string): string {
    const statusMap: Record<string, string> = {
      'PENDING': 'admin.pending',
      'PAID': 'admin.active',
      'SHIPPED': 'admin.shipped',
      'CANCELLED': 'admin.cancelled'
    };
    return this.getBadge(statusMap[status] || status, status);
  }

  getBadge(translationKey: string, fallback: string): string {
    // Pour l'instant, on retourne juste la traduction ou le fallback
    // On pourrait utiliser un BadgeComponent ici mais c'est plus complexe dans un template cell
    return fallback;
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('fr-FR', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  }

  getCurrency(): string {
    return 'TND'; // TODO: Récupérer depuis les paramètres
  }
}
