import { Component, inject, signal, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Chart, registerables } from 'chart.js';
import { AdminService, AdminStats, DashboardStats, SalesChartData } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { RouterLink } from '@angular/router';

Chart.register(...registerables);

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatGridListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    TranslateModule,
    RouterLink
  ],
  template: `
    <div class="dashboard-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">dashboard</mat-icon>
          <h1>{{ 'admin.dashboard' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" routerLink="/admin/packs/new">
            <mat-icon>add</mat-icon>
            <span>{{ 'admin.add_pack' | translate }}</span>
          </button>
        </div>
      </div>
      
      <!-- Loading State -->
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <!-- Error State -->
      <div *ngIf="error()" class="error-container">
        <mat-icon color="warn" class="error-icon">error_outline</mat-icon>
        <p>{{ error() }}</p>
        <button mat-raised-button color="primary" (click)="loadData()">
          {{ 'admin.retry' | translate }}
        </button>
      </div>
      
      <!-- Dashboard Content -->
      <div *ngIf="!loading() && !error()" class="dashboard-content">
        
        <!-- Stats Cards Row 1 -->
        <div class="stats-row">
          <mat-card class="stat-card users-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">group</mat-icon>
              <span class="stat-label">{{ 'admin.total_users' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalUsers | number:'1.0-0' }}</div>
            <div class="stat-change positive">
              <mat-icon>arrow_upward</mat-icon>
              <span>+{{ stats().newUsersLast30Days | number:'1.0-0' }} {{ 'admin.new_this_month' | translate }}</span>
            </div>
          </mat-card>
          
          <mat-card class="stat-card packs-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">inventory_2</mat-icon>
              <span class="stat-label">{{ 'admin.total_packs' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalPacks | number:'1.0-0' }}</div>
            <div class="stat-change">
              <mat-icon>check_circle</mat-icon>
              <span>{{ stats().activePacks | number:'1.0-0' }} {{ 'admin.active' | translate }}</span>
            </div>
          </mat-card>
          
          <mat-card class="stat-card orders-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">shopping_cart</mat-icon>
              <span class="stat-label">{{ 'admin.total_orders' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalOrders | number:'1.0-0' }}</div>
            <div class="stat-change warning">
              <mat-icon>schedule</mat-icon>
              <span>{{ stats().pendingOrders | number:'1.0-0' }} {{ 'admin.pending' | translate }}</span>
            </div>
          </mat-card>
          
          <mat-card class="stat-card revenue-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">paid</mat-icon>
              <span class="stat-label">{{ 'admin.total_revenue' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalRevenue | currency:'€':'symbol':'1.0-0' }}</div>
            <div class="stat-change positive">
              <mat-icon>arrow_upward</mat-icon>
              <span>+{{ stats().revenueLast30Days | currency:'€':'symbol':'1.0-0' }} {{ 'admin.this_month' | translate }}</span>
            </div>
          </mat-card>
        </div>
        
        <!-- Charts Row -->
        <div class="charts-row">
          <mat-card class="chart-card">
            <div class="chart-header">
              <h3>{{ 'admin.sales_by_day' | translate }}</h3>
              <button mat-icon-button [matMenuTriggerFor]="salesMenu">
                <mat-icon>more_vert</mat-icon>
              </button>
              <mat-menu #salesMenu="matMenu">
                <button mat-menu-item (click)="changeSalesPeriod('week')">
                  {{ 'admin.last_week' | translate }}
                </button>
                <button mat-menu-item (click)="changeSalesPeriod('month')">
                  {{ 'admin.last_month' | translate }}
                </button>
                <button mat-menu-item (click)="changeSalesPeriod('year')">
                  {{ 'admin.last_year' | translate }}
                </button>
              </mat-menu>
            </div>
            <div class="chart-container">
              <canvas #salesChart></canvas>
            </div>
          </mat-card>
          
          <mat-card class="chart-card">
            <div class="chart-header">
              <h3>{{ 'admin.sales_by_category' | translate }}</h3>
            </div>
            <div class="chart-container">
              <canvas #categoryChart></canvas>
            </div>
          </mat-card>
        </div>
        
        <!-- Lists Row -->
        <div class="lists-row">
          <mat-card class="list-card">
            <div class="list-header">
              <h3>{{ 'admin.top_packs' | translate }}</h3>
              <button mat-raised-button color="primary" size="small" routerLink="/admin/packs">
                {{ 'admin.view_all' | translate }}
              </button>
            </div>
            <div class="list-content">
              <div *ngFor="let pack of adminStats().topPacks | slice:0:5" class="list-item">
                <div class="item-rank">#{{ $index + 1 }}</div>
                <div class="item-info">
                  <div class="item-name">{{ pack.nom }}</div>
                  <div class="item-details">
                    <span class="item-sales">{{ pack.salesCount | number:'1.0-0' }} {{ 'admin.sales' | translate }}</span>
                    <span class="item-rating">
                      <mat-icon class="star-icon">star</mat-icon>
                      {{ pack.ratingAverage | number:'1.1-2' }}
                    </span>
                  </div>
                </div>
                <div class="item-revenue">{{ pack.prix * pack.salesCount | currency:'€':'symbol':'1.0-0' }}</div>
              </div>
              <div *ngIf="adminStats().topPacks.length === 0" class="empty-state">
                <mat-icon>inventory_2</mat-icon>
                <p>{{ 'admin.no_packs' | translate }}</p>
              </div>
            </div>
          </mat-card>
          
          <mat-card class="list-card">
            <div class="list-header">
              <h3>{{ 'admin.top_users' | translate }}</h3>
              <button mat-raised-button color="primary" size="small" routerLink="/admin/users">
                {{ 'admin.view_all' | translate }}
              </button>
            </div>
            <div class="list-content">
              <div *ngFor="let user of adminStats().topUsers | slice:0:5" class="list-item">
                <div class="item-rank">#{{ $index + 1 }}</div>
                <div class="item-info">
                  <div class="item-name">{{ user.email }}</div>
                  <div class="item-details">
                    <span class="item-orders">{{ user.totalOrders | number:'1.0-0' }} {{ 'admin.orders' | translate }}</span>
                    <span class="item-spent">{{ user.totalSpent | currency:'€':'symbol':'1.0-0' }}</span>
                  </div>
                </div>
                <div class="item-badge" [class.premium="user.totalSpent > 500">
                  {{ user.totalSpent > 500 ? 'VIP' : 'Regular' }}
                </div>
              </div>
              <div *ngIf="adminStats().topUsers.length === 0" class="empty-state">
                <mat-icon>group</mat-icon>
                <p>{{ 'admin.no_users' | translate }}</p>
              </div>
            </div>
          </mat-card>
        </div>
        
        <!-- Recent Activity -->
        <div class="activity-row">
          <mat-card class="activity-card">
            <div class="activity-header">
              <h3>{{ 'admin.recent_orders' | translate }}</h3>
              <button mat-raised-button color="primary" size="small" routerLink="/admin/orders">
                {{ 'admin.view_all' | translate }}
              </button>
            </div>
            <div class="activity-content">
              <div *ngFor="let order of adminStats().recentOrders | slice:0:10" class="activity-item">
                <div class="activity-icon order-icon">
                  <mat-icon>shopping_cart</mat-icon>
                </div>
                <div class="activity-info">
                  <div class="activity-title">
                    {{ 'admin.order' | translate }} #{{ order.id }} - {{ order.userEmail }}
                  </div>
                  <div class="activity-time">
                    {{ order.createdAt | date:'medium' }}
                  </div>
                </div>
                <div class="activity-status" [class.pending="order.status === 'PENDING'" [class.paid="order.status === 'PAID'"]>
                  {{ order.status | translate }}
                </div>
                <div class="activity-amount">{{ order.total | currency:'€':'symbol':'1.0-0' }}</div>
              </div>
              <div *ngIf="adminStats().recentOrders.length === 0" class="empty-state">
                <mat-icon>shopping_cart</mat-icon>
                <p>{{ 'admin.no_orders' | translate }}</p>
              </div>
            </div>
          </mat-card>
        </div>
        
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      max-width: 100%;
      padding: 0;
    }
    
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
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
    
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 24px;
    }
    
    .stat-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      padding: 20px;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    
    .stat-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
    }
    
    .stat-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }
    
    .stat-icon {
      font-size: 24px;
      color: inherit;
    }
    
    .stat-label {
      font-size: 14px;
      color: #7f8c8d;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stat-value {
      font-size: 32px;
      font-weight: 700;
      color: #2c3e50;
      margin-bottom: 8px;
    }
    
    .stat-change {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      color: #7f8c8d;
    }
    
    .stat-change mat-icon {
      font-size: 16px;
    }
    
    .stat-change.positive {
      color: #27ae60;
    }
    
    .stat-change.warning {
      color: #f39c12;
    }
    
    .users-card .stat-icon { color: #3498db; }
    .packs-card .stat-icon { color: #2ecc71; }
    .orders-card .stat-icon { color: #f39c12; }
    .revenue-card .stat-icon { color: #e74c3c; }
    
    .charts-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 20px;
      margin-bottom: 24px;
    }
    
    .chart-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      padding: 20px;
    }
    
    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .chart-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .chart-container {
      position: relative;
      height: 280px;
    }
    
    .lists-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 20px;
      margin-bottom: 24px;
    }
    
    .list-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      padding: 20px;
    }
    
    .list-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .list-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .list-content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .list-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 8px;
      transition: background 0.2s ease;
    }
    
    .list-item:hover {
      background: #e9ecef;
    }
    
    .item-rank {
      font-size: 14px;
      font-weight: 600;
      color: #7f8c8d;
      min-width: 30px;
    }
    
    .item-info {
      flex: 1;
    }
    
    .item-name {
      font-size: 14px;
      font-weight: 500;
      color: #2c3e50;
      margin-bottom: 4px;
    }
    
    .item-details {
      display: flex;
      gap: 16px;
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .item-revenue {
      font-size: 14px;
      font-weight: 600;
      color: #27ae60;
    }
    
    .item-badge {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      background: #e0e0e0;
      color: #7f8c8d;
    }
    
    .item-badge.premium {
      background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
      color: white;
    }
    
    .activity-row {
      display: grid;
      grid-template-columns: 1fr;
      gap: 20px;
    }
    
    .activity-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      padding: 20px;
    }
    
    .activity-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .activity-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .activity-content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .activity-item {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    
    .activity-icon {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .order-icon {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
    
    .activity-icon mat-icon {
      color: white;
    }
    
    .activity-info {
      flex: 1;
    }
    
    .activity-title {
      font-size: 14px;
      font-weight: 500;
      color: #2c3e50;
    }
    
    .activity-time {
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .activity-status {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .activity-status.pending {
      background: #fff3cd;
      color: #856404;
    }
    
    .activity-status.paid {
      background: #d4edda;
      color: #155724;
    }
    
    .activity-amount {
      font-size: 14px;
      font-weight: 600;
      color: #27ae60;
    }
    
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px;
      color: #7f8c8d;
    }
    
    .empty-state mat-icon {
      font-size: 48px;
      color: #bdc3c7;
      margin-bottom: 8px;
    }
    
    .loading-container, .error-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      min-height: 400px;
    }
    
    .loading-container mat-spinner {
      margin-bottom: 16px;
    }
    
    .error-container {
      color: #e74c3c;
    }
    
    .error-icon {
      font-size: 48px;
      margin-bottom: 16px;
    }
    
    .error-container button {
      margin-top: 20px;
    }
    
    @media (max-width: 768px) {
      .stats-row {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .charts-row {
        grid-template-columns: 1fr;
      }
      
      .lists-row {
        grid-template-columns: 1fr;
      }
      
      .page-header {
        flex-direction: column;
        align-items: flex-start;
      }
    }
    
    mat-card {
      background: white;
    }
    
    button[mat-raised-button] {
      border-radius: 8px;
    }
    
    .star-icon {
      font-size: 14px;
      color: #f39c12;
      vertical-align: middle;
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  
  @ViewChild('salesChart') salesChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart') categoryChartRef!: ElementRef<HTMLCanvasElement>;
  
  stats = signal<DashboardStats>({
    totalUsers: 0,
    totalPacks: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    activePacks: 0,
    newUsersLast30Days: 0,
    revenueLast30Days: 0
  });
  
  adminStats = signal<AdminStats>({
    dashboard: this.stats(),
    salesByDay: { labels: [], data: [], label: '' },
    salesByCategory: { labels: [], data: [], label: '' },
    topPacks: [],
    topUsers: [],
    recentOrders: [],
    pendingReviews: []
  });
  
  loading = signal(true);
  error = signal<string | null>(null);
  
  private salesChart: Chart | null = null;
  private categoryChart: Chart | null = null;
  
  ngOnInit(): void {
    this.loadData();
  }
  
  loadData(): void {
    this.loading.set(true);
    this.error.set(null);
    
    this.adminService.getAdminStats().subscribe({
      next: (data) => {
        this.stats.set(data.dashboard);
        this.adminStats.set(data);
        this.loading.set(false);
        this.initCharts();
      },
      error: (err) => {
        this.error.set('Failed to load dashboard data');
        this.loading.set(false);
        console.error('Error loading dashboard:', err);
      }
    });
  }
  
  private initCharts(): void {
    setTimeout(() => {
      this.createSalesChart();
      this.createCategoryChart();
    }, 0);
  }
  
  private createSalesChart(): void {
    const ctx = this.salesChartRef.nativeElement.getContext('2d');
    
    if (this.salesChart) {
      this.salesChart.destroy();
    }
    
    const salesData = this.adminStats().salesByDay;
    
    this.salesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: salesData.labels,
        datasets: [{
          label: salesData.label || 'Sales',
          data: salesData.data,
          borderColor: '#3498db',
          backgroundColor: 'rgba(52, 152, 219, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#3498db',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: '#3498db',
            borderWidth: 1
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: '#7f8c8d'
            }
          },
          y: {
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            },
            ticks: {
              color: '#7f8c8d',
              callback: (value) => `${value}€`
            }
          }
        }
      }
    });
  }
  
  private createCategoryChart(): void {
    const ctx = this.categoryChartRef.nativeElement.getContext('2d');
    
    if (this.categoryChart) {
      this.categoryChart.destroy();
    }
    
    const categoryData = this.adminStats().salesByCategory;
    
    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categoryData.labels,
        datasets: [{
          data: categoryData.data,
          backgroundColor: [
            '#3498db',
            '#2ecc71',
            '#e74c3c',
            '#f39c12',
            '#9b59b6',
            '#1abc9c'
          ],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 15,
              color: '#7f8c8d',
              font: {
                size: 12
              }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleColor: '#fff',
            bodyColor: '#fff',
            borderColor: '#3498db',
            borderWidth: 1,
            callbacks: {
              label: (context) => {
                const label = context.label || '';
                const value = context.parsed || 0;
                return `${label}: ${value}€`;
              }
            }
          }
        }
      }
    });
  }
  
  changeSalesPeriod(period: string): void {
    // In a real implementation, this would fetch data for the selected period
    console.log('Changing sales period to:', period);
  }
}
