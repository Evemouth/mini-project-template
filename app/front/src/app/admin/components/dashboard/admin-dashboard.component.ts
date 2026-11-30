import { Component, inject, signal, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { AdminService, AdminStats, DashboardStats, SalesChartData } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { Chart, registerables } from 'chart.js';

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
    MatProgressSpinnerModule,
    MatMenuModule,
    TranslateModule
  ],
  template: `
    <div class="dashboard-container">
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
      
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <div *ngIf="!loading() && !error()" class="dashboard-content">
        <div class="stats-row">
          <mat-card class="stat-card users-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">group</mat-icon>
              <span class="stat-label">{{ 'admin.total_users' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalUsers | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card packs-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">inventory_2</mat-icon>
              <span class="stat-label">{{ 'admin.total_packs' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalPacks | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card orders-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">shopping_cart</mat-icon>
              <span class="stat-label">{{ 'admin.total_orders' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalOrders | number:'1.0-0' }}</div>
          </mat-card>
          
          <mat-card class="stat-card revenue-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">paid</mat-icon>
              <span class="stat-label">{{ 'admin.total_revenue' | translate }}</span>
            </div>
            <div class="stat-value">{{ stats().totalRevenue | currency:'€':'symbol':'1.0-0' }}</div>
          </mat-card>
        </div>
        
        <div class="charts-row">
          <mat-card class="chart-card">
            <div class="chart-header">
              <h3>{{ 'admin.sales_by_day' | translate }}</h3>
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
        
        <div class="lists-row">
          <mat-card class="list-card">
            <div class="list-header">
              <h3>{{ 'admin.top_packs' | translate }}</h3>
              <button mat-raised-button color="primary" size="small" routerLink="/admin/packs">
                {{ 'admin.view_all' | translate }}
              </button>
            </div>
            <div class="list-content">
              <div *ngFor="let pack of adminStats().topPacks | slice:0:5; let i = index" class="list-item">
                <div class="item-rank">#{{ i + 1 }}</div>
                <div class="item-info">
                  <div class="item-name">{{ pack.nom }}</div>
                </div>
                <div class="item-revenue">{{ pack.prix * pack.salesCount | currency:'€':'symbol':'1.0-0' }}</div>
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
              <div *ngFor="let user of adminStats().topUsers | slice:0:5; let i = index" class="list-item">
                <div class="item-rank">#{{ i + 1 }}</div>
                <div class="item-info">
                  <div class="item-name">{{ user.email }}</div>
                </div>
                <div class="item-amount">{{ user.totalSpent | currency:'€':'symbol':'1.0-0' }}</div>
              </div>
            </div>
          </mat-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container { max-width: 100%; padding: 0; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 16px; }
    .page-title { display: flex; align-items: center; gap: 12px; }
    .title-icon { font-size: 32px; color: #3498db; }
    .page-title h1 { font-size: 24px; font-weight: 600; color: #2c3e50; margin: 0; }
    .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 24px; }
    .stat-card { border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); padding: 20px; }
    .stat-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .stat-icon { font-size: 24px; }
    .stat-label { font-size: 14px; color: #7f8c8d; font-weight: 500; text-transform: uppercase; }
    .stat-value { font-size: 32px; font-weight: 700; color: #2c3e50; }
    .users-card .stat-icon { color: #3498db; }
    .packs-card .stat-icon { color: #2ecc71; }
    .orders-card .stat-icon { color: #f39c12; }
    .revenue-card .stat-icon { color: #e74c3c; }
    .charts-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 20px; margin-bottom: 24px; }
    .chart-card { border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); padding: 20px; }
    .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    .chart-header h3 { font-size: 16px; font-weight: 600; color: #2c3e50; margin: 0; }
    .chart-container { position: relative; height: 280px; }
    .lists-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 20px; }
    .list-card { border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); }
    .list-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; border-bottom: 1px solid #e0e0e0; }
    .list-header h3 { font-size: 16px; font-weight: 600; color: #2c3e50; margin: 0; }
    .list-content { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; }
    .list-item { display: flex; align-items: center; gap: 16px; padding: 12px; background: #f8f9fa; border-radius: 8px; }
    .item-rank { font-size: 14px; font-weight: 600; color: #7f8c8d; min-width: 30px; }
    .item-info { flex: 1; }
    .item-name { font-size: 14px; font-weight: 500; color: #2c3e50; }
    .item-revenue, .item-amount { font-size: 14px; font-weight: 600; color: #27ae60; }
    .loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 20px; }
    .loading-container mat-spinner { margin-bottom: 16px; }
    .loading-container p { color: #7f8c8d; }
    mat-card { background: white; }
    button[mat-raised-button] { border-radius: 8px; }
  `]
})
export class AdminDashboardComponent implements OnInit, AfterViewInit {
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
  
  ngAfterViewInit(): void {
    this.initCharts();
  }
  
  loadData(): void {
    this.loading.set(true);
    
    this.adminService.getAdminStats().subscribe({
      next: (data) => {
        this.stats.set(data.dashboard);
        this.adminStats.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Failed to load dashboard data');
        this.loading.set(false);
        console.error('Error loading dashboard:', err);
      }
    });
  }
  
  private initCharts(): void {
    if (!this.adminStats()) return;
    
    setTimeout(() => {
      this.createSalesChart();
      this.createCategoryChart();
    }, 0);
  }
  
  private createSalesChart(): void {
    const ctx = this.salesChartRef.nativeElement.getContext('2d');
    if (!ctx) return;
    
    if (this.salesChart) {
      this.salesChart.destroy();
    }
    
    const salesData = this.adminStats().salesByDay;
    
    this.salesChart = new Chart(ctx as any, {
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
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
  
  private createCategoryChart(): void {
    const ctx = this.categoryChartRef.nativeElement.getContext('2d');
    if (!ctx) return;
    
    if (this.categoryChart) {
      this.categoryChart.destroy();
    }
    
    const categoryData = this.adminStats().salesByCategory;
    
    this.categoryChart = new Chart(ctx as any, {
      type: 'doughnut',
      data: {
        labels: categoryData.labels,
        datasets: [{
          data: categoryData.data,
          backgroundColor: ['#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
}
