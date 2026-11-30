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
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminOrderView } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-order-list',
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
    TranslateModule,
    RouterLink,
    FormsModule
  ],
  template: `
    <div class="orders-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">shopping_cart</mat-icon>
          <h1>{{ 'admin.orders' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="accent" (click)="exportOrders()">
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
              placeholder="{{ 'admin.search_orders' | translate }}"
            />
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="status-filter">
            <mat-label>{{ 'admin.status' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="selectedStatus" (change)="applyFilter()">
              <option value="">{{ 'admin.all' | translate }}</option>
              <option value="PENDING">{{ 'admin.pending' | translate }}</option>
              <option value="PAID">{{ 'admin.paid' | translate }}</option>
              <option value="SHIPPED">{{ 'admin.shipped' | translate }}</option>
              <option value="CANCELLED">{{ 'admin.cancelled' | translate }}</option>
            </select>
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="date-filter">
            <mat-label>{{ 'admin.sort_by' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="sortBy" (change)="applyFilter()">
              <option value="createdAt">{{ 'admin.date' | translate }}</option>
              <option value="total">{{ 'admin.total' | translate }}</option>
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
              <td mat-cell *matCellDef="let order">
                #{{ order.id }}
              </td>
            </ng-container>
            
            <!-- User -->
            <ng-container matColumnDef="userEmail">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.user' | translate }}
              </th>
              <td mat-cell *matCellDef="let order">
                <div class="user-info">
                  <mat-icon>person</mat-icon>
                  <span>{{ order.userEmail }}</span>
                </div>
              </td>
            </ng-container>
            
            <!-- Items -->
            <ng-container matColumnDef="items">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.items' | translate }}
              </th>
              <td mat-cell *matCellDef="let order">
                <div *ngFor="let item of order.items | slice:0:2" class="item-row">
                  <span class="item-name">{{ item.packName }}</span>
                  <span class="item-quantity">x{{ item.quantity }}</span>
                </div>
                <div *ngIf="order.items.length > 2" class="more-items">
                  +{{ order.items.length - 2 }} more
                </div>
              </td>
            </ng-container>
            
            <!-- Total -->
            <ng-container matColumnDef="total">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.total' | translate }}
              </th>
              <td mat-cell *matCellDef="let order">
                {{ order.total | currency:'€':'symbol':'1.0-2' }}
              </td>
            </ng-container>
            
            <!-- Status -->
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.status' | translate }}
              </th>
              <td mat-cell *matCellDef="let order">
                <span class="status-badge" [class.pending="order.status === 'PENDING'" 
                      [class.paid="order.status === 'PAID'" 
                      [class.shipped="order.status === 'SHIPPED'"
                      [class.cancelled="order.status === 'CANCELLED'">
                  {{ order.status | translate }}
                </span>
              </td>
            </ng-container>
            
            <!-- Date -->
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.date' | translate }}
              </th>
              <td mat-cell *matCellDef="let order">
                {{ order.createdAt | date:'shortDate' }}
              </td>
            </ng-container>
            
            <!-- Actions -->
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.actions' | translate }}
              </th>
              <td mat-cell *matCellDef="let order">
                <button
                  mat-icon-button
                  [matMenuTriggerFor]="menu"
                  class="action-button"
                >
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="viewOrder(order)">
                    <mat-icon>visibility</mat-icon>
                    <span>{{ 'admin.view' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="updateStatus(order, 'PAID')" *ngIf="order.status === 'PENDING'">
                    <mat-icon>check_circle</mat-icon>
                    <span>{{ 'admin.mark_paid' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="updateStatus(order, 'SHIPPED')" *ngIf="order.status === 'PAID'">
                    <mat-icon>local_shipping</mat-icon>
                    <span>{{ 'admin.mark_shipped' | translate }}</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item color="warn" (click)="updateStatus(order, 'CANCELLED')" *ngIf="order.status !== 'CANCELLED'">
                    <mat-icon>cancel</mat-icon>
                    <span>{{ 'admin.cancel' | translate }}</span>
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
        <mat-icon>shopping_cart</mat-icon>
        <h3>{{ 'admin.no_orders' | translate }}</h3>
        <p>{{ 'admin.no_orders_description' | translate }}</p>
      </div>
    </div>
  `,
  styles: [`
    .orders-container {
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
      color: #f39c12;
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
    
    .status-filter, .date-filter {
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
      min-width: 1000px;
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
      align-items: center;
      gap: 8px;
    }
    
    .user-info mat-icon {
      color: #7f8c8d;
    }
    
    .item-row {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      margin-bottom: 2px;
    }
    
    .item-name {
      color: #2c3e50;
    }
    
    .item-quantity {
      color: #7f8c8d;
    }
    
    .more-items {
      font-size: 11px;
      color: #7f8c8d;
      font-style: italic;
    }
    
    .status-badge {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
      text-transform: uppercase;
    }
    
    .status-badge.pending {
      background: #fff3cd;
      color: #856404;
    }
    
    .status-badge.paid {
      background: #d4edda;
      color: #155724;
    }
    
    .status-badge.shipped {
      background: #cce5ff;
      color: #004085;
    }
    
    .status-badge.cancelled {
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
    
    mat-menu-item[color="warn"] mat-icon {
      color: #e74c3c;
    }
    
    .mat-mdc-paginator {
      border-top: 1px solid #e0e0e0;
    }
    
    th.mat-sort-header-sorted {
      color: #3498db;
    }
  `]
})
export class OrderListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly snackBar = inject(MatSnackBar);
  
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  displayedColumns: string[] = ['id', 'userEmail', 'items', 'total', 'status', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<AdminOrderView>([]);
  
  orders = signal<AdminOrderView[]>([]);
  loading = signal(true);
  
  searchQuery = '';
  selectedStatus: string = '';
  sortBy: string = 'createdAt';
  
  ngOnInit(): void {
    this.loadOrders();
  }
  
  loadOrders(): void {
    this.loading.set(true);
    
    this.adminService.adminOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.dataSource.data = orders;
        this.loading.set(false);
        
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        }, 0);
      },
      error: (err) => {
        console.error('Error loading orders:', err);
        this.snackBar.open('Failed to load orders', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
  
  applyFilter(): void {
    let filteredData = [...this.orders()];
    
    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filteredData = filteredData.filter(order =>
        order.userEmail.toLowerCase().includes(query) ||
        order.id.toString().includes(query) ||
        order.items.some(item => 
          item.packName.toLowerCase().includes(query) ||
          item.packSlug.toLowerCase().includes(query)
        )
      );
    }
    
    // Filter by status
    if (this.selectedStatus) {
      filteredData = filteredData.filter(order => order.status === this.selectedStatus);
    }
    
    this.dataSource.data = filteredData;
    
    if (this.paginator) {
      this.paginator.firstPage();
    }
  }
  
  viewOrder(order: AdminOrderView): void {
    // In a real implementation, this would navigate to order details
    console.log('Viewing order:', order.id);
  }
  
  updateStatus(order: AdminOrderView, status: string): void {
    this.adminService.updateOrderStatus(order.id, status).subscribe({
      next: (updatedOrder) => {
        this.loadOrders();
        this.snackBar.open(
          `Order ${status.toLowerCase()} successfully`,
          'Close',
          { duration: 3000 }
        );
      },
      error: (err) => {
        console.error('Error updating order status:', err);
        this.snackBar.open('Failed to update order status', 'Close', { duration: 5000 });
      }
    });
  }
  
  exportOrders(): void {
    this.adminService.exportOrders().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `orders-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        this.snackBar.open('Orders exported successfully', 'Close', { duration: 3000 });
      },
      error: (err) => {
        console.error('Error exporting orders:', err);
        this.snackBar.open('Failed to export orders', 'Close', { duration: 5000 });
      }
    });
  }
}
