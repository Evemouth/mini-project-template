import { Component, inject, signal, OnInit, ViewChild, ElementRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { AdminService, AdminStats, DashboardStats, AdminOrderView, AdminReviewView, SeriesData, TopPackStats } from '../../admin.service';
import { AnimatedCounterComponent } from '../shared/animated-counter.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { BadgeComponent } from '../shared/badge.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { Chart, registerables } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../../auth/auth.service';

// Enregistrer tous les composants Chart.js nécessaires
Chart.register(...registerables);

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    AnimatedCounterComponent,
    SkeletonLoaderComponent,
    BadgeComponent,
    StarRatingComponent,
    BaseChartDirective
  ],
  template: `
    <div class="dashboard">
      <!-- En-tête -->
      <div class="dashboard-header">
        <p class="dashboard-welcome">Bonjour, {{ adminEmail() }}</p>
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
            <div class="stat-value-row">
              <app-animated-counter 
                [value]="stats()?.totalRevenue || 0" 
                [duration]="1000" 
                class="stat-value"
              />
              <span class="stat-unit">€</span>
            </div>
            @if (revenueVariation()) {
              <div class="stat-variation" [class.positive]="revenueVariation()!.isIncrease" [class.negative]="!revenueVariation()!.isIncrease">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  @if (revenueVariation()!.isIncrease) {
                    <polyline points="22,11 12,17 12,1"/>
                  } @else {
                    <polyline points="22,11 12,1 12,17"/>
                  }
                </svg>
                <span>{{ revenueVariation()!.isIncrease ? '+' : '-' }}{{ revenueVariation()!.value | number:'1.0-1' }}%</span>
              </div>
            }
          }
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
            <div class="stat-value-row">
              <app-animated-counter 
                [value]="stats()?.totalOrders || 0" 
                [duration]="1000" 
                class="stat-value"
              />
            </div>
            @if (ordersVariation()) {
              <div class="stat-variation" [class.positive]="ordersVariation()!.isIncrease" [class.negative]="!ordersVariation()!.isIncrease">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  @if (ordersVariation()!.isIncrease) {
                    <polyline points="22,11 12,17 12,1"/>
                  } @else {
                    <polyline points="22,11 12,1 12,17"/>
                  }
                </svg>
                <span>{{ ordersVariation()!.isIncrease ? '+' : '-' }}{{ ordersVariation()!.value | number:'1.0-1' }}%</span>
              </div>
            }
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
            <div class="stat-value-row">
              <app-animated-counter 
                [value]="stats()?.totalUsers || 0" 
                [duration]="1000" 
                class="stat-value"
              />
            </div>
            @if (usersVariation()) {
              <div class="stat-variation" [class.positive]="usersVariation()!.isIncrease" [class.negative]="!usersVariation()!.isIncrease">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  @if (usersVariation()!.isIncrease) {
                    <polyline points="22,11 12,17 12,1"/>
                  } @else {
                    <polyline points="22,11 12,1 12,17"/>
                  }
                </svg>
                <span>{{ usersVariation()!.isIncrease ? '+' : '-' }}{{ usersVariation()!.value | number:'1.0-1' }}%</span>
              </div>
            }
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
            <div class="stat-value-row">
              <app-animated-counter 
                [value]="stats()?.totalPacks || 0" 
                [duration]="1000" 
                class="stat-value"
              />
            </div>
            @if (packsVariation()) {
              <div class="stat-variation" [class.positive]="packsVariation()!.isIncrease" [class.negative]="!packsVariation()!.isIncrease">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  @if (packsVariation()!.isIncrease) {
                    <polyline points="22,11 12,17 12,1"/>
                  } @else {
                    <polyline points="22,11 12,1 12,17"/>
                  }
                </svg>
                <span>{{ packsVariation()!.isIncrease ? '+' : '-' }}{{ packsVariation()!.value | number:'1.0-1' }}%</span>
              </div>
            }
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
              @for (pack of adminStats()?.topPacks || []; track pack.packId; let i = $index) {
                <div class="top-pack-item">
                  <div class="pack-rank">
                    @if (i === 0) {
                      <span class="rank-badge gold">🥇</span>
                    } @else if (i === 1) {
                      <span class="rank-badge silver">🥈</span>
                    } @else if (i === 2) {
                      <span class="rank-badge bronze">🥉</span>
                    } @else {
                      <span class="rank-number">{{ i + 1 }}</span>
                    }
                  </div>
                  <div class="pack-info">
                    <span class="pack-name">{{ pack.name }}</span>
                    <span class="pack-sales">{{ pack.salesCount }} {{ 'admin.dashboard.sales' | translate }}</span>
                  </div>
                  <div class="pack-bar">
                    <div class="bar-fill" [style.width.%]="getBarWidth(pack.salesCount ?? 0)"></div>
                  </div>
                  <span class="pack-revenue">{{ pack.revenue | number:'1.2-2' }} €</span>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- Dernières commandes -->
      <div class="recent-section">
        <div class="section-header">
          <h3>{{ 'admin.dashboard.recent_orders' | translate }}</h3>
        </div>
        @if (loading()) {
          <app-skeleton-loader type="custom" height="200px" />
        } @else if (recentOrders().length === 0) {
          <div class="empty-state">
            <p>{{ 'admin.dashboard.no_orders' | translate }}</p>
          </div>
        } @else {
          <div class="recent-orders-list">
            @for (order of recentOrders(); track order.id) {
              <div class="recent-order-item">
                <div class="order-customer">{{ order.userEmail }}</div>
                <div class="order-total">{{ order.total | number:'1.2-2' }} €</div>
                <div class="order-status">
                  <app-badge [variant]="getOrderStatusVariant(order.status)" [rounded]="true">
                    {{ getOrderStatusText(order.status) | translate }}
                  </app-badge>
                </div>
                <div class="order-date">{{ formatRelativeDate(order.createdAt) }}</div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Avis récents -->
      <div class="recent-section">
        <div class="section-header">
          <h3>{{ 'admin.dashboard.recent_reviews' | translate }}</h3>
        </div>
        @if (loading()) {
          <app-skeleton-loader type="custom" height="200px" />
        } @else if (recentReviews().length === 0) {
          <div class="empty-state">
            <p>{{ 'admin.dashboard.no_reviews' | translate }}</p>
          </div>
        } @else {
          <div class="recent-reviews-list">
            @for (review of recentReviews(); track review.id) {
              <div class="recent-review-item">
                <div class="review-header">
                  <span class="review-user">{{ review.userEmail }}</span>
                  <span class="review-pack">sur {{ review.packName }}</span>
                </div>
                <div class="review-rating">
                  <app-star-rating [value]="review.rating" [editable]="false" />
                </div>
                <div class="review-comment">{{ review.comment || 'Pas de commentaire' }}</div>
                <div class="review-date">{{ formatRelativeDate(review.createdAt) }}</div>
              </div>
            }
          </div>
        }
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
      grid-template-columns: repeat(4, 1fr);
      gap: var(--admin-space-lg);
      margin-bottom: var(--admin-space-xl);
    }
    
    @media (max-width: 900px) {
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    
    @media (max-width: 560px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }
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
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .stat-icon svg {
      width: 24px;
      height: 24px;
    }
    
    .stat-icon.revenue {
      background: linear-gradient(135deg, var(--admin-accent) 0%, var(--admin-accent-2) 100%);
      color: white;
    }
    
    .stat-icon.orders {
      background: linear-gradient(135deg, var(--admin-success) 0%, #059669 100%);
      color: white;
    }
    
    .stat-icon.users {
      background: linear-gradient(135deg, var(--admin-warning) 0%, #d97706 100%);
      color: white;
    }
    
    .stat-icon.packs {
      background: linear-gradient(135deg, var(--admin-info) 0%, #0284c7 100%);
      color: white;
    }
    
    .stat-label {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      font-weight: var(--font-weight-medium);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stat-value {
      font-size: var(--admin-font-size-2xl);
      font-weight: var(--admin-font-weight-bold);
      color: var(--admin-text);
    }
    
    .stat-value-row {
      display: flex;
      align-items: baseline;
      gap: var(--admin-space-xs);
      margin-bottom: var(--admin-space-xs);
    }
    
    .stat-unit {
      font-size: var(--admin-font-size-lg);
      color: var(--admin-text-muted);
      font-weight: var(--admin-font-weight-medium);
    }
    
    .stat-variation {
      display: inline-flex;
      align-items: center;
      gap: var(--admin-space-xs);
      font-size: var(--admin-font-size-sm);
      font-weight: var(--admin-font-weight-medium);
      padding: var(--admin-space-xs) var(--admin-space-sm);
      border-radius: var(--admin-radius-sm);
      background: var(--admin-surface-2);
    }
    
    .stat-variation svg {
      width: 14px;
      height: 14px;
    }
    
    .stat-variation.positive {
      color: var(--admin-success);
    }
    
    .stat-variation.negative {
      color: var(--admin-danger);
    }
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
      min-width: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .rank-badge {
      font-size: var(--admin-font-size-lg);
    }
    
    .rank-number {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: var(--admin-surface-2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--admin-font-size-xs);
      font-weight: var(--admin-font-weight-bold);
      color: var(--admin-text-muted);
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
      font-size: var(--admin-font-size-sm);
      font-weight: var(--admin-font-weight-semibold);
      color: var(--admin-text);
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
        padding: var(--admin-space-md);
      }
      
      .stats-grid {
        grid-template-columns: repeat(2, 1fr);
      }
      
      .period-selector {
        flex-wrap: wrap;
      }
      
      .recent-order-item {
        grid-template-columns: 1fr;
        gap: var(--admin-space-sm);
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
  private readonly authService = inject(AuthService);
  
  loading = signal(true);
  stats = signal<DashboardStats | null>(null);
  adminStats = signal<AdminStats | null>(null);
  period = signal<'7d' | '30d' | '12m'>('30d');
  recentOrders = signal<AdminOrderView[]>([]);
  recentReviews = signal<AdminReviewView[]>([]);
  
  // Email de l'admin
  adminEmail = computed(() => this.authService.email());
  
  // Pour les variations
  revenueVariation = computed(() => {
    const statsData = this.stats();
    if (!statsData || !statsData.previousPeriod) return null;
    const current = statsData.totalRevenue;
    const previous = statsData.previousPeriod.revenue;
    if (previous === 0) return null;
    const variation = ((current - previous) / previous) * 100;
    return {
      value: Math.abs(variation),
      isPositive: variation >= 0,
      isIncrease: variation > 0
    };
  });
  
  ordersVariation = computed(() => {
    const statsData = this.stats();
    if (!statsData || !statsData.previousPeriod) return null;
    const current = statsData.totalOrders;
    const previous = statsData.previousPeriod.orders;
    if (previous === 0) return null;
    const variation = ((current - previous) / previous) * 100;
    return {
      value: Math.abs(variation),
      isPositive: variation >= 0,
      isIncrease: variation > 0
    };
  });
  
  usersVariation = computed(() => {
    // Pas de previousPeriod pour users pour l'instant
    return null as { value: number; isPositive: boolean; isIncrease: boolean } | null;
  });
  packsVariation = computed(() => {
    // Pas de previousPeriod pour packs pour l'instant
    return null as { value: number; isPositive: boolean; isIncrease: boolean } | null;
  });
  
  // Référence au canvas pour le graphique
  @ViewChild('revenueChart', { static: false }) revenueChartRef!: ElementRef<HTMLCanvasElement>;
  private revenueChart: Chart | null = null;
  
  // Respect prefers-reduced-motion
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  async ngOnInit(): Promise<void> {
    await this.loadStats();
  }

  async loadStats(): Promise<void> {
    this.loading.set(true);
    try {
      // Charger les stats du dashboard avec la période
      const dashboardData = await this.adminService.getAdminStats(this.period()).toPromise();
      this.adminStats.set(dashboardData || null);
      
      // Extraire les stats du dashboard depuis adminStats
      if (dashboardData) {
        this.stats.set(dashboardData.dashboard);
        
        // Utiliser les données de adminStats pour recentOrders et pendingReviews
        if (dashboardData.recentOrders && dashboardData.recentOrders.length > 0) {
          this.recentOrders.set(dashboardData.recentOrders.slice(0, 5) as AdminOrderView[]);
        }
        if (dashboardData.pendingReviews && dashboardData.pendingReviews.length > 0) {
          this.recentReviews.set(dashboardData.pendingReviews.slice(0, 3) as AdminReviewView[]);
        }
      }
      
      this.createRevenueChart();
    } catch (error) {
      console.error('Error loading stats:', error);
      // En cas d'erreur, charger des données mockées pour le dev
      this.loadMockData();
    } finally {
      this.loading.set(false);
    }
  }
  
  private loadMockData(): void {
    // Données mockées pour le développement
    this.stats.set({
      totalRevenue: 12500,
      totalOrders: 45,
      totalUsers: 230,
      totalPacks: 12,
      pendingOrders: 5,
      activePacks: 10,
      newUsersLast30Days: 45,
      revenueLast30Days: 8500
    });
    
    const mockDashboard: DashboardStats = {
      totalRevenue: 12500,
      totalOrders: 45,
      totalUsers: 230,
      totalPacks: 12,
      pendingOrders: 5,
      activePacks: 10,
      newUsersLast30Days: 45,
      revenueLast30Days: 8500,
      previousPeriod: { revenue: 10000, orders: 35 }
    };
    
    this.stats.set(mockDashboard);
    
    this.adminStats.set({
      dashboard: mockDashboard,
      previousPeriod: mockDashboard.previousPeriod!,
      series: [
        { label: '2026-11-25', revenue: 1200, orders: 5 },
        { label: '2026-11-26', revenue: 1500, orders: 7 },
        { label: '2026-11-27', revenue: 1800, orders: 8 },
        { label: '2026-11-28', revenue: 2000, orders: 9 },
        { label: '2026-11-29', revenue: 2500, orders: 11 },
        { label: '2026-11-30', revenue: 3000, orders: 13 },
        { label: '2026-12-01', revenue: 3500, orders: 15 }
      ],
      topPacks: [
        { packId: 1, name: 'Pack Premium', salesCount: 15, revenue: 4500 },
        { packId: 2, name: 'Pack Standard', salesCount: 12, revenue: 3600 },
        { packId: 3, name: 'Pack Basique', salesCount: 8, revenue: 2400 },
        { packId: 4, name: 'Pack Pro', salesCount: 6, revenue: 1800 },
        { packId: 5, name: 'Pack Démo', salesCount: 4, revenue: 1200 }
      ],
      topUsers: [],
      recentOrders: this.recentOrders(),
      pendingReviews: this.recentReviews()
    });
    
    this.recentOrders.set([
      { id: 1, userEmail: 'user1@exemple.com', status: 'PAID', total: 150, createdAt: '2026-12-01T10:00:00Z', items: [] } as AdminOrderView,
      { id: 2, userEmail: 'user2@exemple.com', status: 'PENDING', total: 200, createdAt: '2026-12-01T09:00:00Z', items: [] } as AdminOrderView,
      { id: 3, userEmail: 'user3@exemple.com', status: 'PAID', total: 180, createdAt: '2026-11-30T14:00:00Z', items: [] } as AdminOrderView,
      { id: 4, userEmail: 'user4@exemple.com', status: 'SHIPPED', total: 220, createdAt: '2026-11-29T16:00:00Z', items: [] } as AdminOrderView,
      { id: 5, userEmail: 'user5@exemple.com', status: 'PAID', total: 99, createdAt: '2026-11-28T11:00:00Z', items: [] } as AdminOrderView
    ]);
    
    this.recentReviews.set([
      { id: 1, userEmail: 'user1@exemple.com', packSlug: 'pack-premium', packName: 'Pack Premium', rating: 5, comment: 'Excellent produit!', createdAt: '2026-12-01T10:00:00Z', adminReply: null, repliedAt: null } as AdminReviewView,
      { id: 2, userEmail: 'user2@exemple.com', packSlug: 'pack-standard', packName: 'Pack Standard', rating: 4, comment: 'Très bon', createdAt: '2026-11-30T14:00:00Z', adminReply: null, repliedAt: null } as AdminReviewView,
      { id: 3, userEmail: 'user3@exemple.com', packSlug: 'pack-basique', packName: 'Pack Basique', rating: 5, comment: 'Parfait!', createdAt: '2026-11-29T15:00:00Z', adminReply: null, repliedAt: null } as AdminReviewView
    ]);
    
    this.createRevenueChart();
  }

  async changePeriod(period: '7d' | '30d' | '12m'): Promise<void> {
    this.period.set(period);
    await this.loadStats();
  }

  private createRevenueChart(): void {
    const ctx = this.revenueChartRef.nativeElement;
    if (!ctx) return;

    // Détruire le graphique précédent s'il existe
    if (this.revenueChart) {
      this.revenueChart.destroy();
    }

    const seriesData = this.adminStats()?.series || [];
    
    // Extraire les labels et les données
    const labels = seriesData.map(s => s.label);
    const revenueData = seriesData.map(s => s.revenue);
    const ordersData = seriesData.map(s => s.orders);
    
    this.revenueChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Revenu',
            data: revenueData,
            type: 'line',
            borderColor: 'var(--admin-accent)',
            backgroundColor: 'rgba(99, 102, 241, 0.2)',
            fill: true,
            tension: 0.4,
            yAxisID: 'y',
            borderWidth: 3
          },
          {
            label: 'Commandes',
            data: ordersData,
            type: 'bar',
            backgroundColor: 'rgba(6, 182, 212, 0.6)',
            borderColor: 'var(--admin-accent-2)',
            borderWidth: 1,
            yAxisID: 'y1'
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
              text: 'Revenu (€)',
              color: 'var(--admin-text)'
            },
            grid: {
              color: 'var(--admin-border)'
            },
            ticks: {
              color: 'var(--admin-text-muted)',
              callback: (value: number | string) => `${value} €`
            }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            title: {
              display: true,
              text: 'Commandes',
              color: 'var(--admin-text)'
            },
            grid: {
              drawOnChartArea: false
            },
            ticks: {
              color: 'var(--admin-text-muted)'
            }
          },
          x: {
            grid: {
              color: 'var(--admin-border)'
            },
            ticks: {
              color: 'var(--admin-text-muted)'
            }
          }
        },
        plugins: {
          legend: {
            labels: {
              color: 'var(--admin-text)',
              usePointStyle: true,
              padding: 20
            }
          },
          tooltip: {
            backgroundColor: 'var(--admin-surface)',
            titleColor: 'var(--admin-text)',
            bodyColor: 'var(--admin-text-muted)',
            borderColor: 'var(--admin-border)',
            borderWidth: 1
          }
        }
      }
    });
  }

  getOrderStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'info' {
    const variantMap: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
      'PAID': 'success',
      'PENDING': 'warning',
      'SHIPPED': 'info',
      'CANCELLED': 'danger'
    };
    return variantMap[status] || 'info';
  }

  getOrderStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      'PAID': 'status_paid',
      'PENDING': 'status_pending',
      'SHIPPED': 'status_shipped',
      'CANCELLED': 'status_cancelled'
    };
    return statusMap[status] || status;
  }

  formatRelativeDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return 'Aujourd\'hui';
    if (diffInDays === 1) return 'Hier';
    if (diffInDays < 7) return `Il y a ${diffInDays} jours`;
    if (diffInDays < 30) return `Il y a ${Math.floor(diffInDays / 7)} semaines`;
    return date.toLocaleDateString('fr-FR');
  }

  getBarWidth(maxCount: number): number {
    const topPacks = this.adminStats()?.topPacks || [];
    if (topPacks.length === 0) return 0;
    const max = Math.max(...topPacks.map(p => p.salesCount ?? 0));
    return (maxCount / max) * 100;
  }
}
