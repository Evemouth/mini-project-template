import { Component, inject, signal, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { AdminService, AdminStats, DashboardStats } from '../../admin.service';
import { AnimatedCounterComponent } from '../shared/animated-counter.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { Chart, registerables } from 'chart.js';

// Enregistrer tous les composants Chart.js nécessaires
Chart.register(...registerables);

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, TranslateModule, AnimatedCounterComponent, SkeletonLoaderComponent],
  template: `
    <div class="dashboard">
      <!-- En-tête -->
      <div class="dashboard-header">
        <h1>{{ 'admin.dashboard.title' | translate }}</h1>
        <p class="dashboard-subtitle">{{ 'admin.dashboard.subtitle' | translate }}</p>
      </div>

      <!-- Sélecteur de période -->
      <div class="period-selector">
        <button 
          class="period-btn"
          [class.active]="period() === '7d'"
          (click)="changePeriod('7d')"
        >
          {{ 'admin.dashboard.7d' | translate }}
        </button>
        <button 
          class="period-btn"
          [class.active]="period() === '30d'"
          (click)="changePeriod('30d')"
        >
          {{ 'admin.dashboard.30d' | translate }}
        </button>
        <button 
          class="period-btn"
          [class.active]="period() === '12m'"
          (click)="changePeriod('12m')"
        >
          {{ 'admin.dashboard.12m' | translate }}
        </button>
      </div>

      <!-- Cartes de statistiques -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-icon revenue">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="1" x2="12" y2="23"/>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
            </div>
            <span class="stat-label">{{ 'admin.dashboard.total_revenue' | translate }}</span>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="text" width="100px" height="32px" />
          } @else {
            <app-animated-counter 
              [value]="stats()?.totalRevenue || 0" 
              [duration]="1000" 
              class="stat-value"
            />
          }
          <span class="stat-unit">{{ 'catalog.currency' | translate }}</span>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-icon orders">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
            </div>
            <span class="stat-label">{{ 'admin.dashboard.total_orders' | translate }}</span>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="text" width="60px" height="32px" />
          } @else {
            <app-animated-counter 
              [value]="stats()?.totalOrders || 0" 
              [duration]="1000" 
              class="stat-value"
            />
          }
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-icon users">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <span class="stat-label">{{ 'admin.dashboard.total_users' | translate }}</span>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="text" width="60px" height="32px" />
          } @else {
            <app-animated-counter 
              [value]="stats()?.totalUsers || 0" 
              [duration]="1000" 
              class="stat-value"
            />
          }
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <div class="stat-icon packs">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
                <line x1="12" y1="22.08" x2="12" y2="12"/>
              </svg>
            </div>
            <span class="stat-label">{{ 'admin.dashboard.total_packs' | translate }}</span>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="text" width="60px" height="32px" />
          } @else {
            <app-animated-counter 
              [value]="stats()?.totalPacks || 0" 
              [duration]="1000" 
              class="stat-value"
            />
          }
        </div>
      </div>

      <!-- Graphiques -->
      <div class="charts-grid">
        <!-- Graphique CA et commandes -->
        <div class="chart-card">
          <div class="chart-header">
            <h3>{{ 'admin.dashboard.sales_trend' | translate }}</h3>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="custom" height="300px" />
          } @else {
            <canvas #revenueChart class="chart-canvas"></canvas>
          }
        </div>

        <!-- Top 5 packs -->
        <div class="chart-card">
          <div class="chart-header">
            <h3>{{ 'admin.dashboard.top_packs' | translate }}</h3>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="custom" height="300px" />
          } @else {
            <div class="top-packs-list">
              @for (pack of adminStats()?.topPacks || []; track pack.id; let i = $index) {
                <div class="top-pack-item">
                  <div class="pack-rank">{{ i + 1 }}</div>
                  <div class="pack-info">
                    <span class="pack-name">{{ pack.nom }}</span>
                    <span class="pack-sales">{{ pack.salesCount }} {{ 'admin.dashboard.sales' | translate }}</span>
                  </div>
                  <div class="pack-bar">
                    <div class="bar-fill" [style.width.%]="getBarWidth(pack.salesCount ?? 0)"></div>
                  </div>
                  <span class="pack-revenue">{{ (pack.prix ?? 0) * (pack.salesCount ?? 0) | number:'1.0-0' }} {{ 'catalog.currency' | translate }}</span>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard {
      padding: var(--space-lg);
      max-width: 1400px;
      margin: 0 auto;
    }
    
    .dashboard-header {
      margin-bottom: var(--space-lg);
    }
    
    .dashboard-header h1 {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0 0 var(--space-sm);
    }
    
    .dashboard-subtitle {
      color: var(--text-secondary);
      font-size: var(--font-size-lg);
      margin: 0;
    }
    
    .period-selector {
      display: flex;
      gap: var(--space-sm);
      margin-bottom: var(--space-xl);
    }
    
    .period-btn {
      padding: var(--space-sm) var(--space-md);
      border: 1px solid var(--border-light);
      background: var(--surface);
      color: var(--text-secondary);
      border-radius: var(--radius);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .period-btn:hover {
      border-color: var(--accent-500);
      color: var(--accent-500);
      background: rgba(99, 102, 241, 0.1);
    }
    
    .period-btn.active {
      background: var(--accent-500);
      border-color: var(--accent-500);
      color: white;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
      margin-bottom: var(--space-xl);
    }
    
    .stat-card {
      background: var(--surface);
      border-radius: 16px;
      padding: var(--space-lg);
      border: 1px solid var(--border-light);
      transition: transform var(--transition), box-shadow var(--transition);
      box-shadow: var(--shadow-sm);
    }
    
    .stat-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--shadow-lg);
    }
    
    .stat-card-header {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      margin-bottom: var(--space-md);
    }
    
    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: var(--radius);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .stat-icon svg {
      width: 24px;
      height: 24px;
    }
    
    .stat-icon.revenue {
      background: rgba(99, 102, 241, 0.15);
      color: var(--accent-500);
    }
    
    .stat-icon.orders {
      background: rgba(34, 197, 94, 0.15);
      color: var(--success-500);
    }
    
    .stat-icon.users {
      background: rgba(245, 158, 11, 0.15);
      color: var(--warning-500);
    }
    
    .stat-icon.packs {
      background: rgba(59, 130, 246, 0.15);
      color: var(--info-500);
    }
    
    .stat-label {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      font-weight: var(--font-weight-medium);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stat-value {
      font-size: var(--font-size-3xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      display: inline-block;
    }
    
    .stat-unit {
      font-size: var(--font-size-lg);
      color: var(--text-secondary);
      margin-left: var(--space-xs);
    }
    
    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
      gap: var(--space-lg);
    }
    
    .chart-card {
      background: var(--surface);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      border: 1px solid var(--border-light);
    }
    
    .chart-header {
      margin-bottom: var(--space-md);
    }
    
    .chart-header h3 {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }
    
    .chart-canvas {
      max-height: 300px;
    }
    
    .top-packs-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }
    
    .top-pack-item {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      padding: var(--space-md);
      background: var(--bg-tertiary);
      border-radius: var(--radius);
    }
    
    .pack-rank {
      width: 32px;
      height: 32px;
      background: var(--accent-500);
      color: white;
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      flex-shrink: 0;
    }
    
    .pack-info {
      flex: 1;
    }
    
    .pack-name {
      display: block;
      font-size: var(--font-size-md);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }
    
    .pack-sales {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }
    
    .pack-bar {
      flex: 2;
      height: 8px;
      background: var(--bg-tertiary);
      border-radius: var(--radius);
      overflow: hidden;
    }
    
    .bar-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--accent-500), var(--cyan-500));
      border-radius: var(--radius);
      transition: width var(--transition);
    }
    
    .pack-revenue {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--success-500);
      white-space: nowrap;
    }
    
    /* Responsive */
    @media (max-width: 1024px) {
      .charts-grid {
        grid-template-columns: 1fr;
      }
    }
    
    @media (max-width: 768px) {
      .dashboard {
        padding: var(--space-md);
      }
      
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .period-selector {
        flex-wrap: wrap;
      }
    }
    
    @media (max-width: 480px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  
  loading = signal(true);
  stats = signal<DashboardStats | null>(null);
  adminStats = signal<AdminStats | null>(null);
  period = signal<'7d' | '30d' | '12m'>('30d');
  
  // Référence au canvas pour le graphique
  private revenueChart: Chart | null = null;

  async ngOnInit(): Promise<void> {
    await this.loadStats();
  }

  async loadStats(): Promise<void> {
    this.loading.set(true);
    try {
      // Charger les stats du dashboard
      const dashboardData = await this.adminService.getDashboardStats().toPromise();
      this.stats.set(dashboardData || null);
      
      // Charger les stats détaillées
      const adminData = await this.adminService.getAdminStats().toPromise();
      this.adminStats.set(adminData || null);
      
      this.createRevenueChart();
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      this.loading.set(false);
    }
  }

  async changePeriod(period: '7d' | '30d' | '12m'): Promise<void> {
    this.period.set(period);
    // Pour l'instant, la période n'est pas utilisée dans les appels existants
    // On recharge juste les données
    await this.loadStats();
  }

  private createRevenueChart(): void {
    const ctx = document.getElementById('revenueChart') as HTMLCanvasElement | null;
    if (!ctx) return;

    // Détruire le graphique précédent s'il existe
    if (this.revenueChart) {
      this.revenueChart.destroy();
    }

    const salesData = this.adminStats()?.salesByDay || { labels: [], data: [], label: '' };
    
    this.revenueChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: salesData.labels,
        datasets: [
          {
            label: salesData.label || 'CA',
            data: salesData.data,
            borderColor: 'var(--accent-500)',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            fill: true,
            tension: 0.4,
            yAxisID: 'y'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        scales: {
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            title: {
              display: true,
              text: 'Ventes'
            },
            grid: {
              color: 'var(--border-light)'
            },
            ticks: {
              color: 'var(--text-secondary)'
            }
          },
          x: {
            grid: {
              color: 'var(--border-light)'
            },
            ticks: {
              color: 'var(--text-secondary)'
            }
          }
        },
        plugins: {
          legend: {
            labels: {
              color: 'var(--text-primary)',
              usePointStyle: true,
              padding: 20
            }
          },
          tooltip: {
            backgroundColor: 'var(--surface)',
            titleColor: 'var(--text-primary)',
            bodyColor: 'var(--text-secondary)',
            borderColor: 'var(--border-light)',
            borderWidth: 1
          }
        }
      }
    });
  }

  getBarWidth(maxCount: number): number {
    const topPacks = this.adminStats()?.topPacks || [];
    if (topPacks.length === 0) return 0;
    const max = Math.max(...topPacks.map(p => p.salesCount ?? 0));
    return (maxCount / max) * 100;
  }
}
