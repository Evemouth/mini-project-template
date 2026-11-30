import { Component, inject, signal, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdminService, AdminStats, SalesChartData } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatGridListModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    TranslateModule
  ],
  template: `
    <div class="analytics-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">analytics</mat-icon>
          <h1>{{ 'admin.analytics' | translate }}</h1>
        </div>
      </div>
      
      <!-- Loading -->
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <!-- Content -->
      <div *ngIf="!loading()" class="analytics-content">
        
        <!-- Overview Stats -->
        <div class="stats-grid">
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">trending_up</mat-icon>
              <span class="stat-label">{{ 'admin.total_revenue' | translate }}</span>
            </div>
            <div class="stat-value">{{ adminStats()?.dashboard.totalRevenue | currency:'€':'symbol':'1.0-0' }}</div>
            <div class="stat-change positive">
              <mat-icon>arrow_upward</mat-icon>
              <span>+{{ adminStats()?.dashboard.revenueLast30Days | currency:'€':'symbol':'1.0-0' }} {{ 'admin.last_30_days' | translate }}</span>
            </div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">shopping_cart</mat-icon>
              <span class="stat-label">{{ 'admin.total_orders' | translate }}</span>
            </div>
            <div class="stat-value">{{ adminStats()?.dashboard.totalOrders | number:'1.0-0' }}</div>
            <div class="stat-change">
              <mat-icon>shopping_basket</mat-icon>
              <span>{{ adminStats()?.dashboard.pendingOrders | number:'1.0-0' }} {{ 'admin.pending' | translate }}</span>
            </div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">group</mat-icon>
              <span class="stat-label">{{ 'admin.total_users' | translate }}</span>
            </div>
            <div class="stat-value">{{ adminStats()?.dashboard.totalUsers | number:'1.0-0' }}</div>
            <div class="stat-change positive">
              <mat-icon>person_add</mat-icon>
              <span>+{{ adminStats()?.dashboard.newUsersLast30Days | number:'1.0-0' }} {{ 'admin.new_users' | translate }}</span>
            </div>
          </mat-card>
          
          <mat-card class="stat-card">
            <div class="stat-header">
              <mat-icon class="stat-icon">inventory_2</mat-icon>
              <span class="stat-label">{{ 'admin.total_packs' | translate }}</span>
            </div>
            <div class="stat-value">{{ adminStats()?.dashboard.totalPacks | number:'1.0-0' }}</div>
            <div class="stat-change">
              <mat-icon>check_circle</mat-icon>
              <span>{{ adminStats()?.dashboard.activePacks | number:'1.0-0' }} {{ 'admin.active' | translate }}</span>
            </div>
          </mat-card>
        </div>
        
        <!-- Charts Row -->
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
        
        <!-- Top Items Row -->
        <div class="lists-row">
          <mat-card class="list-card">
            <div class="list-header">
              <h3>{{ 'admin.top_packs' | translate }}</h3>
            </div>
            <div class="list-content">
              <div *ngFor="let pack of adminStats()?.topPacks | slice:0:5; let i = index" class="list-item">
                <div class="item-rank">#{{ i + 1 }}</div>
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
              <div *ngIf="!adminStats()?.topPacks.length" class="empty-state">
                <mat-icon>inventory_2</mat-icon>
                <p>{{ 'admin.no_data' | translate }}</p>
              </div>
            </div>
          </mat-card>
          
          <mat-card class="list-card">
            <div class="list-header">
              <h3>{{ 'admin.top_users' | translate }}</h3>
            </div>
            <div class="list-content">
              <div *ngFor="let user of adminStats()?.topUsers | slice:0:5; let i = index" class="list-item">
                <div class="item-rank">#{{ i + 1 }}</div>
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
              <div *ngIf="!adminStats()?.topUsers.length" class="empty-state">
                <mat-icon>group</mat-icon>
                <p>{{ 'admin.no_data' | translate }}</p>
              </div>
            </div>
          </mat-card>
        </div>
        
        <!-- Recent Activity -->
        <div class="activity-row">
          <mat-card class="activity-card">
            <div class="activity-header">
              <h3>{{ 'admin.recent_orders' | translate }}</h3>
            </div>
            <div class="activity-content">
              <div *ngFor="let order of adminStats()?.recentOrders | slice:0:10" class="activity-item">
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
              <div *ngIf="!adminStats()?.recentOrders.length" class="empty-state">
                <mat-icon>shopping_cart</mat-icon>
                <p>{{ 'admin.no_data' | translate }}</p>
              </div>
            </div>
          </mat-card>
        </div>
        
      </div>
    </div>
  `,
  styles: [`
    .analytics-container {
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
      color: #9b59b6;
    }
    
    .page-title h1 {
      font-size: 24px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .stats-grid {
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
      color: #9b59b6;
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
      height: 300px;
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
    }
    
    .list-header {
      padding: 16px 20px;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .list-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .list-content {
      padding: 16px 20px;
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
    }
    
    .activity-header {
      padding: 16px 20px;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .activity-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .activity-content {
      padding: 16px 20px;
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
    
    .star-icon {
      font-size: 14px;
      color: #f39c12;
      vertical-align: middle;
    }
    
    mat-card {
      background: white;
    }
    
    @media (max-width: 768px) {
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .charts-row {
        grid-template-columns: 1fr;
      }
      
      .lists-row {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AdminAnalyticsComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  
  @ViewChild('salesChart') salesChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart') categoryChartRef!: ElementRef<HTMLCanvasElement>;
  
  adminStats = signal<AdminStats | null>(null);
  loading = signal(true);
  
  private salesChart: Chart | null = null;
  private categoryChart: Chart | null = null;
  
  ngOnInit(): void {
    this.loadData();
  }
  
  loadData(): void {
    this.loading.set(true);
    
    this.adminService.getAdminStats().subscribe({
      next: (data) => {
        this.adminStats.set(data);
        this.loading.set(false);
        this.initCharts();
      },
      error: (err) => {
        console.error('Error loading analytics:', err);
        this.loading.set(false);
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
    
    const salesData = this.adminStats()?.salesByDay;
    
    if (!salesData) return;
    
    this.salesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: salesData.labels,
        datasets: [{
          label: salesData.label || 'Sales',
          data: salesData.data,
          borderColor: '#9b59b6',
          backgroundColor: 'rgba(155, 89, 182, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#9b59b6',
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
            borderColor: '#9b59b6',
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
    
    const categoryData = this.adminStats()?.salesByCategory;
    
    if (!categoryData) return;
    
    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categoryData.labels,
        datasets: [{
          data: categoryData.data,
          backgroundColor: [
            '#9b59b6',
            '#3498db',
            '#2ecc71',
            '#e74c3c',
            '#f39c12',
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
            borderColor: '#9b59b6',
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
}
