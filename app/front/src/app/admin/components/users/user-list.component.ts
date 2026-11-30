import { Component, inject, signal, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatChipModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService, UserAdminView } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationDialogComponent } from '../shared/confirmation-dialog.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatChipModule,
    TranslateModule,
    RouterLink,
    FormsModule
  ],
  template: `
    <div class="users-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">group</mat-icon>
          <h1>{{ 'admin.users' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="accent" (click)="exportUsers()">
            <mat-icon>download</mat-icon>
            <span>{{ 'admin.export' | translate }}</span>
          </button>
        </div>
      </div>
      
      <!-- Filters -->
      <mat-card class="filters-card">
        <div class="filters-content">
          <mat-form-field appearance="outline" class="search-field">
            <mat-icon matPrefix>search</mat-icon>
            <input
              matInput
              [(ngModel)]="searchQuery"
              (input)="applyFilter()"
              placeholder="{{ 'admin.search_users' | translate }}"
            />
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="role-filter">
            <mat-label>{{ 'admin.role' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="selectedRole" (change)="applyFilter()">
              <option value="">{{ 'admin.all' | translate }}</option>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="status-filter">
            <mat-label>{{ 'admin.status' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="selectedStatus" (change)="applyFilter()">
              <option value="">{{ 'admin.all' | translate }}</option>
              <option value="true">{{ 'admin.active' | translate }}</option>
              <option value="false">{{ 'admin.inactive' | translate }}</option>
            </select>
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="sort-filter">
            <mat-label>{{ 'admin.sort_by' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="sortBy" (change)="applyFilter()">
              <option value="createdAt">{{ 'admin.date' | translate }}</option>
              <option value="totalOrders">{{ 'admin.orders' | translate }}</option>
              <option value="totalSpent">{{ 'admin.spent' | translate }}</option>
            </select>
          </mat-form-field>
        </div>
      </mat-card>
      
      <!-- Loading -->
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <!-- Table -->
      <mat-card *ngIf="!loading()" class="table-card">
        <div class="table-container">
          <table mat-table [dataSource]="dataSource" matSort (matSortChange)="applyFilter()">
            
            <!-- ID -->
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.id' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                #{{ user.id }}
              </td>
            </ng-container>
            
            <!-- User Info -->
            <ng-container matColumnDef="userInfo">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.user' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                <div class="user-info">
                  <div class="user-name">{{ user.firstName }} {{ user.lastName }}</div>
                  <div class="user-email">{{ user.email }}</div>
                </div>
              </td>
            </ng-container>
            
            <!-- Roles -->
            <ng-container matColumnDef="roles">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.roles' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                <div class="roles-container">
                  <mat-chip *ngFor="let role of user.roles" class="role-chip" [class.admin="role === 'ADMIN'" [class.user="role === 'USER'">
                    {{ role }}
                  </mat-chip>
                </div>
              </td>
            </ng-container>
            
            <!-- Stats -->
            <ng-container matColumnDef="stats">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.stats' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                <div class="stats-container">
                  <div class="stat-item">
                    <mat-icon>shopping_cart</mat-icon>
                    <span>{{ user.totalOrders | number:'1.0-0' }}</span>
                  </div>
                  <div class="stat-item">
                    <mat-icon>paid</mat-icon>
                    <span>{{ user.totalSpent | currency:'€':'symbol':'1.0-0' }}</span>
                  </div>
                </div>
              </td>
            </ng-container>
            
            <!-- Status -->
            <ng-container matColumnDef="isActive">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.status' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                <span class="status-badge" [class.active="user.isActive" [class.inactive="!user.isActive">
                  {{ user.isActive ? ('admin.active' | translate) : ('admin.inactive' | translate) }}
                </span>
              </td>
            </ng-container>
            
            <!-- Last Login -->
            <ng-container matColumnDef="lastLoginAt">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.last_login' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                {{ user.lastLoginAt | date:'shortDate' || ('admin.never' | translate) }}
              </td>
            </ng-container>
            
            <!-- Date -->
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.created_at' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                {{ user.createdAt | date:'shortDate' }}
              </td>
            </ng-container>
            
            <!-- Actions -->
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.actions' | translate }}
              </th>
              <td mat-cell *matCellDef="let user">
                <button
                  mat-icon-button
                  [matMenuTriggerFor]="menu"
                  class="action-button"
                >
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="viewUser(user)">
                    <mat-icon>visibility</mat-icon>
                    <span>{{ 'admin.view' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="viewOrders(user)">
                    <mat-icon>shopping_cart</mat-icon>
                    <span>{{ 'admin.view_orders' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="openEditRolesDialog(user)">
                    <mat-icon>admin_panel_settings</mat-icon>
                    <span>{{ 'admin.edit_roles' | translate }}</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item (click)="toggleActive(user)">
                    <mat-icon>{{ user.isActive ? 'pause_circle' : 'play_circle' }}</mat-icon>
                    <span>{{ user.isActive ? ('admin.deactivate' | translate) : ('admin.activate' | translate) }}</span>
                  </button>
                </mat-menu>
              </td>
            </ng-container>
            
            <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
          </table>
        </div>
        
        <mat-paginator
          [pageSizeOptions]="[10, 25, 50, 100]"
          showFirstLastButtons
          [pageSize]="25"
          (page)="applyFilter()"
        ></mat-paginator>
      </mat-card>
      
      <!-- Empty State -->
      <div *ngIf="!loading() && dataSource.data.length === 0" class="empty-state">
        <mat-icon>group</mat-icon>
        <h3>{{ 'admin.no_users' | translate }}</h3>
        <p>{{ 'admin.no_users_description' | translate }}</p>
      </div>
    </div>
  `,
  styles: [`
    .users-container {
      max-width: 100%;
      padding: 0;
    }
    
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 16px;
    }
    
    .page-title {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .title-icon {
      font-size: 32px;
      color: #3498db;
    }
    
    .page-title h1 {
      font-size: 24px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .filters-card {
      margin-bottom: 20px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .filters-content {
      display: flex;
      gap: 16px;
      padding: 16px;
      flex-wrap: wrap;
      align-items: center;
    }
    
    .search-field {
      flex: 1;
      min-width: 250px;
    }
    
    .role-filter, .status-filter, .sort-filter {
      min-width: 150px;
    }
    
    .table-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .table-container {
      overflow-x: auto;
    }
    
    table {
      width: 100%;
      min-width: 1200px;
    }
    
    th {
      font-weight: 600;
      color: #2c3e50;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      background: #f8f9fa;
    }
    
    td {
      font-size: 14px;
      color: #2c3e50;
    }
    
    .user-info {
      display: flex;
      flex-direction: column;
    }
    
    .user-name {
      font-weight: 500;
      color: #2c3e50;
    }
    
    .user-email {
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .roles-container {
      display: flex;
      gap: 4px;
      flex-wrap: wrap;
    }
    
    .role-chip {
      font-size: 11px;
      font-weight: 500;
      height: 24px;
      line-height: 24px;
    }
    
    .role-chip.admin {
      background: #3498db;
      color: white;
    }
    
    .role-chip.user {
      background: #2ecc71;
      color: white;
    }
    
    .stats-container {
      display: flex;
      gap: 16px;
    }
    
    .stat-item {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
    }
    
    .stat-item mat-icon {
      font-size: 16px;
      color: #7f8c8d;
    }
    
    .status-badge {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .status-badge.active {
      background: #d4edda;
      color: #155724;
    }
    
    .status-badge.inactive {
      background: #f8d7da;
      color: #721c24;
    }
    
    .action-button {
      color: #7f8c8d;
    }
    
    mat-paginator {
      background: transparent;
      color: #2c3e50;
    }
    
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      text-align: center;
    }
    
    .empty-state mat-icon {
      font-size: 64px;
      color: #bdc3c7;
      margin-bottom: 16px;
    }
    
    .empty-state h3 {
      font-size: 18px;
      color: #2c3e50;
      margin: 0 0 8px 0;
    }
    
    .empty-state p {
      color: #7f8c8d;
      margin: 0;
    }
    
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
    }
    
    .loading-container mat-spinner {
      margin-bottom: 16px;
    }
    
    .loading-container p {
      color: #7f8c8d;
    }
    
    mat-form-field {
      width: 100%;
    }
    
    .header-actions button {
      border-radius: 8px;
    }
    
    mat-menu {
      min-width: 180px;
    }
    
    mat-menu-item {
      font-size: 14px;
    }
    
    mat-menu-item mat-icon {
      margin-right: 8px;
      color: #7f8c8d;
    }
    
    .mat-mdc-paginator {
      border-top: 1px solid #e0e0e0;
    }
    
    th.mat-sort-header-sorted {
      color: #3498db;
    }
  `]
})
export class UserListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  displayedColumns: string[] = ['id', 'userInfo', 'roles', 'stats', 'isActive', 'lastLoginAt', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<UserAdminView>([]);
  
  users = signal<UserAdminView[]>([]);
  loading = signal(true);
  
  searchQuery = '';
  selectedRole: string = '';
  selectedStatus: string = '';
  sortBy: string = 'createdAt';
  
  ngOnInit(): void {
    this.loadUsers();
  }
  
  loadUsers(): void {
    this.loading.set(true);
    
    this.adminService.getAllUsersAdmin().subscribe({
      next: (users) => {
        this.users.set(users);
        this.dataSource.data = users;
        this.loading.set(false);
        
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        }, 0);
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.snackBar.open('Failed to load users', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
  
  applyFilter(): void {
    let filteredData = [...this.users()];
    
    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filteredData = filteredData.filter(user =>
        user.email.toLowerCase().includes(query) ||
        user.firstName?.toLowerCase().includes(query) ||
        user.lastName?.toLowerCase().includes(query)
      );
    }
    
    // Filter by role
    if (this.selectedRole) {
      filteredData = filteredData.filter(user => user.roles.includes(this.selectedRole));
    }
    
    // Filter by status
    if (this.selectedStatus) {
      const isActive = this.selectedStatus === 'true';
      filteredData = filteredData.filter(user => user.isActive === isActive);
    }
    
    this.dataSource.data = filteredData;
    
    if (this.paginator) {
      this.paginator.firstPage();
    }
  }
  
  viewUser(user: UserAdminView): void {
    // In a real implementation, this would navigate to user details
    console.log('Viewing user:', user.id);
  }
  
  viewOrders(user: UserAdminView): void {
    // In a real implementation, this would navigate to user orders
    console.log('Viewing orders for user:', user.id);
  }
  
  openEditRolesDialog(user: UserAdminView): void {
    // In a real implementation, this would open a dialog to edit user roles
    console.log('Opening edit roles dialog for user:', user.id);
    this.snackBar.open('Edit roles dialog would open here', 'Close', { duration: 3000 });
  }
  
  toggleActive(user: UserAdminView): void {
    const newStatus = !user.isActive;
    
    this.adminService.toggleUserActive(user.id, newStatus).subscribe({
      next: () => {
        this.loadUsers();
        this.snackBar.open(
          `User ${newStatus ? 'activated' : 'deactivated'} successfully`,
          'Close',
          { duration: 3000 }
        );
      },
      error: (err) => {
        console.error('Error toggling user active:', err);
        this.snackBar.open('Failed to update user status', 'Close', { duration: 5000 });
      }
    });
  }
  
  exportUsers(): void {
    this.adminService.exportUsers().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        this.snackBar.open('Users exported successfully', 'Close', { duration: 3000 });
      },
      error: (err) => {
        console.error('Error exporting users:', err);
        this.snackBar.open('Failed to export users', 'Close', { duration: 5000 });
      }
    });
  }
}
