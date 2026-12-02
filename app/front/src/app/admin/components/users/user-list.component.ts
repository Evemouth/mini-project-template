import { Component, inject, signal, computed, OnInit, AfterViewInit, ViewChild, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminService, UserAdminView } from '../../admin.service';
import { DataTableComponent, DataTableColumn, SortDirection } from '../shared/data-table.component';
import { BadgeComponent } from '../shared/badge.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { AnimatedCounterComponent } from '../shared/animated-counter.component';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    FormsModule,
    RouterLink,
    DataTableComponent,
    BadgeComponent,
    SkeletonLoaderComponent,
    AnimatedCounterComponent,
    FormatDatePipe
  ],
  template: `
    <div class="user-list">
      <!-- En-tête -->
      <div class="user-list-header">
        <div class="header-content">
          <h1>{{ 'admin.nav.users' | translate }}</h1>
          <p class="header-subtitle">{{ 'admin.manage_users' | translate }}</p>
        </div>
      </div>

      <!-- Cartes de résumé -->
      <div class="summary-grid">
        <div class="summary-card">
          <span class="summary-label">{{ 'admin.total_users' | translate }}</span>
          <app-animated-counter [value]="users().length" [duration]="900" class="summary-value" />
        </div>
        <div class="summary-card">
          <span class="summary-label">{{ 'admin.total_admins' | translate }}</span>
          <app-animated-counter [value]="adminCount()" [duration]="900" class="summary-value" />
        </div>
        <div class="summary-card">
          <span class="summary-label">{{ 'admin.new_this_month' | translate }}</span>
          <app-animated-counter [value]="newThisMonth()" [duration]="900" class="summary-value" />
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
            [placeholder]="'admin.search_users' | translate"
            (ngModelChange)="searchQuery.set($event); debounceSearch()"
          />
        </div>

        <div class="filter-group">
          <select [ngModel]="roleFilter()" (ngModelChange)="roleFilter.set($event); applyFilters()" [attr.aria-label]="'admin.user_role' | translate">
            <option value="">{{ 'admin.all_roles' | translate }}</option>
            <option value="USER">{{ 'admin.role_user' | translate }}</option>
            <option value="ADMIN">{{ 'admin.role_admin' | translate }}</option>
          </select>
        </div>

        <div class="filter-group">
          <select [ngModel]="sortPreset" (ngModelChange)="sortPreset = $event; onSortPresetChange()" [attr.aria-label]="'admin.sort_recent' | translate">
            <option value="recent">{{ 'admin.sort_recent' | translate }}</option>
            <option value="oldest">{{ 'admin.sort_oldest' | translate }}</option>
            <option value="email_asc">{{ 'admin.sort_email_asc' | translate }}</option>
            <option value="spent_desc">{{ 'admin.sort_spent_desc' | translate }}</option>
          </select>
        </div>

        @if (hasActiveFilters()) {
          <button class="btn btn-secondary btn-reset" (click)="resetFilters()">
            {{ 'admin.reset' | translate }}
          </button>
        }
      </div>

      <!-- Templates de cellules (hors @if pour que ViewChild les trouve toujours) -->
      <ng-template #userTemplate let-user>
        <span class="user-cell">
          <span class="avatar" [style.background]="avatarColor(user.email)">{{ initial(user.email) }}</span>
          <span class="user-email">{{ user.email }}</span>
        </span>
      </ng-template>

      <ng-template #roleTemplate let-user>
        <app-badge [variant]="user.role === 'ADMIN' ? 'primary' : 'secondary'" [rounded]="true">
          {{ (user.role === 'ADMIN' ? 'admin.role_admin' : 'admin.role_user') | translate }}
        </app-badge>
      </ng-template>

      <ng-template #dateTemplate let-user>
        <span class="date-cell" [title]="user.createdAt | formatDate:'full'">
          <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          {{ user.createdAt | formatDate }}
        </span>
      </ng-template>

      <ng-template #actionsTemplate let-user>
        <button
          class="btn-icon"
          [routerLink]="['/admin/users', user.id, 'orders']"
          (click)="$event.stopPropagation()"
          [attr.title]="'admin.view_orders' | translate"
          [attr.aria-label]="'admin.view_orders' | translate"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </button>
      </ng-template>

      <!-- Tableau -->
      <div class="users-table">
        @if (loading()) {
          <app-skeleton-loader type="custom" height="400px" />
        } @else {
          <app-data-table
            [data]="filteredUsers()"
            [columns]="userColumns"
            [pageSize]="10"
            [showSearch]="false"
            [showPagination]="true"
            [sortable]="true"
            [trackByKey]="'id'"
            (sortChange)="onSortChange($event)"
            (rowClick)="goToUserOrders($event)"
          ></app-data-table>
        }
      </div>
    </div>
  `,
  styles: [`
    .user-list {
      padding: var(--space-lg);
      max-width: 1400px;
      margin: 0 auto;
    }

    .user-list-header {
      margin-bottom: var(--space-xl);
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

    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
    }

    .summary-card {
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      transition: transform var(--transition), box-shadow var(--transition);
    }

    .summary-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }

    .summary-label {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .summary-value {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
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

    .filter-group select {
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs);
    }

    .filter-group select:focus {
      outline: none;
    }

    .btn-reset {
      white-space: nowrap;
    }

    .users-table {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      overflow: hidden;
    }

    .user-cell {
      display: inline-flex;
      align-items: center;
      gap: var(--space-sm);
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

    .user-email {
      font-size: var(--font-size-sm);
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

    /* Badges de rôle : pastille ronde devant le texte */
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

    /* Lignes : fondu décalé + survol (désactivé si prefers-reduced-motion) */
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
    }

    @keyframes rowIn {
      from { opacity: 0; transform: translateY(6px); }
    }

    @media (max-width: 768px) {
      .summary-grid {
        grid-template-columns: 1fr;
      }

      .filters-panel {
        flex-direction: column;
        align-items: stretch;
      }

      .search-group {
        flex: none;
      }
    }
  `]
})
export class UserListComponent implements OnInit, AfterViewInit {
  private readonly adminService = inject(AdminService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  @ViewChild('userTemplate', { static: false }) userTemplate!: TemplateRef<unknown>;
  @ViewChild('roleTemplate', { static: false }) roleTemplate!: TemplateRef<unknown>;
  @ViewChild('dateTemplate', { static: false }) dateTemplate!: TemplateRef<unknown>;
  @ViewChild('actionsTemplate', { static: false }) actionsTemplate!: TemplateRef<unknown>;

  users = signal<UserAdminView[]>([]);
  filteredUsers = signal<UserAdminView[]>([]);
  loading = signal(true);

  searchQuery = signal('');
  roleFilter = signal('');
  sortPreset = 'recent';
  sortKey = 'createdAt';
  sortDir: 'asc' | 'desc' = 'desc';

  userColumns: DataTableColumn<UserAdminView>[] = [];

  private searchTimeout: ReturnType<typeof setTimeout> | undefined;

  adminCount = computed(() => this.users().filter(u => u.role === 'ADMIN').length);

  newThisMonth = computed(() => {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return this.users().filter(u => u.createdAt && new Date(u.createdAt) >= firstOfMonth).length;
  });

  hasActiveFilters = computed(() => !!this.searchQuery().trim() || !!this.roleFilter());

  async ngOnInit(): Promise<void> {
    await this.loadUsers();
  }

  ngAfterViewInit(): void {
    this.userColumns = [
      { key: 'email', header: 'admin.email', sortable: true, cellTemplate: this.userTemplate },
      { key: 'role', header: 'admin.user_role', sortable: true, width: '130px', align: 'center', cellTemplate: this.roleTemplate },
      { key: 'createdAt', header: 'admin.joined', sortable: true, width: '190px', cellTemplate: this.dateTemplate },
      { key: 'totalOrders', header: 'admin.orders_count', sortable: true, width: '120px', align: 'center', cell: (u) => String(u.totalOrders ?? 0) },
      { key: 'totalSpent', header: 'admin.total_spent', sortable: true, width: '140px', align: 'right', cell: (u) => this.formatPrice(u.totalSpent) },
      { key: 'actions', header: 'admin.actions', sortable: false, width: '90px', align: 'center', cellTemplate: this.actionsTemplate }
    ];
  }

  async loadUsers(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.adminService.getAllUsersAdmin().toPromise();
      // L'API renvoie une page { content: [...] } (ou une liste selon l'endpoint)
      const list: UserAdminView[] = Array.isArray(res) ? res : (res as unknown as { content?: UserAdminView[] })?.content ?? [];
      this.users.set(list);
      this.applyFilters();
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      this.loading.set(false);
    }
  }

  debounceSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.applyFilters(), 300);
  }

  onSortPresetChange(): void {
    switch (this.sortPreset) {
      case 'oldest': this.sortKey = 'createdAt'; this.sortDir = 'asc'; break;
      case 'email_asc': this.sortKey = 'email'; this.sortDir = 'asc'; break;
      case 'spent_desc': this.sortKey = 'totalSpent'; this.sortDir = 'desc'; break;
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
    this.roleFilter.set('');
    this.sortPreset = 'recent';
    this.sortKey = 'createdAt';
    this.sortDir = 'desc';
    this.applyFilters();
  }

  applyFilters(): void {
    let result = [...this.users()];

    const query = this.searchQuery().trim().toLowerCase();
    if (query) {
      result = result.filter(u => u.email.toLowerCase().includes(query));
    }

    if (this.roleFilter()) {
      result = result.filter(u => u.role === this.roleFilter());
    }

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

    this.filteredUsers.set(result);
  }

  goToUserOrders(user: UserAdminView): void {
    this.router.navigate(['/admin/users', user.id, 'orders']);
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
