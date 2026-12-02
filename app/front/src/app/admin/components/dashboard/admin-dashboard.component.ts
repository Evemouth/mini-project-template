import { Component, inject, signal, OnInit, ViewChild, ElementRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AdminService, DashboardStats, AdminOrderView, AdminReviewView, AdminStats } from '../../admin.service';
import { AnimatedCounterComponent } from '../shared/animated-counter.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { BadgeComponent } from '../shared/badge.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { Chart, registerables } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../../auth/auth.service';
import { RouterLink } from '@angular/router';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';
import { ReviewReplyDialogComponent } from '../reviews/review-reply-dialog.component';

// Enregistrer tous les composants Chart.js nécessaires
Chart.register(...registerables);

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    RouterLink,
    AnimatedCounterComponent,
    SkeletonLoaderComponent,
    BadgeComponent,
    StarRatingComponent,
    BaseChartDirective,
    FormatDatePipe,
    ReviewReplyDialogComponent
  ],
  template: `
    <div class="dashboard">
      <!-- En-tête -->
      <div class="dashboard-header">
        <h1>{{ 'admin.dashboard.hello' | translate }}</h1>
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

      <!-- Erreur API -->
      @if (error()) {
        <div class="error-state">
          <p>{{ error() }}</p>
          <button class="btn btn-primary" (click)="loadStats()">
            {{ 'admin.retry' | translate }}
          </button>
        </div>
      }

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
                [duration]="900" 
                class="stat-value"
              />
              <span class="stat-unit">€</span>
            </div>
            @if (revenueVariation()) {
              <div class="stat-variation" [class.positive]="revenueVariation()!.isIncrease" [class.negative]="!revenueVariation()!.isIncrease">
                @if (revenueVariation()!.isIncrease) {
                  <span class="variation-icon">▲</span>
                } @else {
                  <span class="variation-icon">▼</span>
                }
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
                [duration]="900" 
                class="stat-value"
              />
            </div>
            @if (ordersVariation()) {
              <div class="stat-variation" [class.positive]="ordersVariation()!.isIncrease" [class.negative]="!ordersVariation()!.isIncrease">
                @if (ordersVariation()!.isIncrease) {
                  <span class="variation-icon">▲</span>
                } @else {
                  <span class="variation-icon">▼</span>
                }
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
                [duration]="900" 
                class="stat-value"
              />
            </div>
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
                [duration]="900" 
                class="stat-value"
              />
            </div>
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
          } @else if (error()) {
            <div class="empty-state">{{ error() }}</div>
          } @else {
            <div class="chart-container">
              <canvas 
                baseChart
                [data]="revenueChartData()"
                [options]="revenueChartOptions"
                [type]="'bar'"
              ></canvas>
            </div>
          }
        </div>

        <!-- Top 5 packs -->
        <div class="chart-card">
          <div class="chart-header">
            <h3>{{ 'admin.dashboard.top_packs' | translate }}</h3>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="custom" height="300px" />
          } @else if ((adminStats()?.topPacks || []).length === 0) {
            <div class="empty-state">{{ 'admin.dashboard.no_data' | translate }}</div>
          } @else {
            <div class="top-packs-list">
              @for (pack of adminStats()?.topPacks || []; track pack.packId; let i = $index) {
                <div class="top-pack-item" [style.animation-delay.ms]="i * 60">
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
                    <div class="bar-fill" [style.width.%]="getBarWidth(pack.salesCount)"></div>
                  </div>
                  <span class="pack-revenue">{{ pack.revenue | number:'1.2-2' }} €</span>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- Dernières commandes et Avis récents -->
      <div class="recent-grid">
        <!-- Dernières commandes -->
        <div class="card recent-section">
          <div class="section-header">
            <h3>{{ 'admin.dashboard.recent_orders' | translate }}</h3>
            <a [routerLink]="['/admin/orders']" class="view-all-link">
              {{ 'admin.dashboard.view_all' | translate }} →
            </a>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="custom" height="150px" />
          } @else if (ordersError()) {
            <div class="empty-state error-state">{{ ordersError() }}</div>
          } @else if (recentOrders().length === 0) {
            <div class="empty-state">{{ 'admin.dashboard.no_orders' | translate }}</div>
          } @else {
            <div class="recent-orders-list">
              @for (order of recentOrders(); track order.id; let i = $index) {
                <div class="recent-order-item" [style.animation-delay.ms]="i * 60">
                  <div class="order-avatar" [style.background]="avatarColor(order.userEmail)">
                    <span class="avatar-text">{{ getInitial(order.userEmail) }}</span>
                  </div>
                  <div class="order-details">
                    <div class="order-customer">{{ order.userEmail }}</div>
                    <div class="order-total">{{ order.total | number:'1.2-2' }} €</div>
                  </div>
                  <div class="order-status">
                    <app-badge [variant]="getOrderStatusVariant(order.status)" [rounded]="true">
                      {{ getOrderStatusText(order.status) | translate }}
                    </app-badge>
                  </div>
                  <div class="order-date">
                    <span class="date-cell" [title]="order.createdAt | formatDate:'full'">
                      <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      {{ order.createdAt | formatDate }}
                    </span>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Avis récents -->
        <div class="card recent-section">
          <div class="section-header">
            <h3>{{ 'admin.dashboard.recent_reviews' | translate }}</h3>
            <a [routerLink]="['/admin/reviews']" class="view-all-link">
              {{ 'admin.dashboard.view_all' | translate }} →
            </a>
          </div>
          @if (loading()) {
            <app-skeleton-loader type="custom" height="150px" />
          } @else if (reviewsError()) {
            <div class="empty-state error-state">{{ reviewsError() }}</div>
          } @else if (recentReviews().length === 0) {
            <div class="empty-state">{{ 'admin.dashboard.no_reviews' | translate }}</div>
          } @else {
            <div class="recent-reviews-list">
              @for (review of recentReviews(); track review.id; let i = $index) {
                <div class="recent-review-item" [style.animation-delay.ms]="i * 60">
                  <div class="review-avatar" [style.background]="avatarColor(review.userEmail)">
                    <span class="avatar-text">{{ getInitial(review.userEmail) }}</span>
                  </div>
                  <div class="review-details">
                    <div class="review-header">
                      <span class="review-user">{{ review.userEmail }}</span>
                      <span class="review-pack">sur {{ review.packName }}</span>
                      <button
                        type="button"
                        class="btn btn-sm btn-secondary reply-btn"
                        (click)="openReply(review)"
                      >{{ 'admin.reviews.reply' | translate }}</button>
                    </div>
                    <div class="review-rating">
                      <app-star-rating [value]="review.rating" [editable]="false" [size]="16" [color]="'warning'" />
                    </div>
                    @if (review.comment) {
                      <div class="review-comment">{{ review.comment }}</div>
                    } @else {
                      <div class="review-comment">{{ 'admin.dashboard.no_comment' | translate }}</div>
                    }
                    <div class="review-date">
                      <span class="date-cell" [title]="review.createdAt | formatDate:'full'">
                        <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {{ review.createdAt | formatDate }}
                      </span>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- Pop-up de réponse à un avis (réutilisé depuis la page Avis) -->
      @if (replyReview()) {
        <app-review-reply-dialog
          [review]="replyReview()!"
          [editMode]="false"
          (saved)="onReplySaved($event)"
          (cancelled)="replyReview.set(null)"
        />
      }
    </div>
  `,
  styles: [`
    .dashboard {
      padding: var(--admin-space-xl);
      max-width: 1400px;
      margin: 0 auto;
    }
    
    .dashboard-header {
      margin-bottom: var(--admin-space-xl);
    }
    
    .dashboard-header h1 {
      font-size: var(--admin-font-size-2xl);
      font-weight: 700;
      color: var(--admin-text);
      margin: 0 0 var(--admin-space-sm);
    }
    
    .dashboard-subtitle {
      color: var(--admin-text-muted);
      font-size: var(--admin-font-size-lg);
      margin: 0;
    }
    
    .period-selector {
      display: flex;
      gap: var(--admin-space-sm);
      margin-bottom: var(--admin-space-xl);
    }
    
    .period-btn {
      padding: var(--admin-space-sm) var(--admin-space-md);
      border: 1px solid var(--admin-border);
      background: var(--admin-surface);
      color: var(--admin-text-secondary);
      border-radius: var(--admin-radius);
      font-size: var(--admin-font-size-sm);
      font-weight: 500;
      cursor: pointer;
      transition: all var(--admin-transition);
    }
    
    .period-btn:hover {
      border-color: var(--admin-accent);
      color: var(--admin-accent);
      background: rgba(99, 102, 241, 0.1);
    }
    
    .period-btn.active {
      background: var(--admin-accent);
      border-color: var(--admin-accent);
      color: var(--admin-text-inverse);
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
      background: var(--admin-surface);
      border-radius: var(--admin-radius-lg);
      padding: var(--admin-space-lg);
      border: 1px solid var(--admin-border);
      transition: transform var(--admin-transition), box-shadow var(--admin-transition);
      box-shadow: var(--admin-shadow);
    }
    
    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--admin-shadow-md);
    }
    
    .stat-card-header {
      display: flex;
      align-items: center;
      gap: var(--admin-space-md);
      margin-bottom: var(--admin-space-md);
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
      font-size: var(--admin-font-size-sm);
      color: var(--admin-text-muted);
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stat-value {
      font-size: var(--admin-font-size-2xl);
      font-weight: 700;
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
      font-weight: 500;
    }
    
    .stat-variation {
      display: inline-flex;
      align-items: center;
      gap: var(--admin-space-xs);
      font-size: var(--admin-font-size-sm);
      font-weight: 500;
      padding: 4px 8px;
      border-radius: var(--admin-radius-sm);
      background: var(--admin-surface-2);
    }
    
    .variation-icon {
      font-size: 12px;
      font-weight: 700;
    }
    
    .stat-variation.positive {
      color: var(--admin-success);
    }
    
    .stat-variation.negative {
      color: var(--admin-danger);
    }
    
    .charts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
      gap: var(--admin-space-lg);
      margin-bottom: var(--admin-space-xl);
    }
    
    @media (max-width: 1024px) {
      .charts-grid {
        grid-template-columns: 1fr;
      }
    }
    
    .chart-card {
      background: var(--admin-surface);
      border-radius: var(--admin-radius-lg);
      padding: var(--admin-space-lg);
      border: 1px solid var(--admin-border);
    }
    
    .chart-header {
      margin-bottom: var(--admin-space-md);
    }
    
    .chart-header h3 {
      font-size: var(--admin-font-size-lg);
      font-weight: 600;
      color: var(--admin-text);
      margin: 0;
    }
    
    .chart-container {
      position: relative;
      height: 300px;
    }
    
    .top-packs-list {
      display: flex;
      flex-direction: column;
      gap: var(--admin-space-md);
    }
    
    .top-pack-item {
      display: flex;
      align-items: center;
      gap: var(--admin-space-md);
      padding: var(--admin-space-md);
      background: var(--admin-surface-2);
      border-radius: var(--admin-radius);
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
      background: var(--admin-surface);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: var(--admin-font-size-xs);
      font-weight: 600;
      color: var(--admin-text-muted);
    }
    
    .pack-info {
      flex: 1;
      min-width: 0;
    }
    
    .pack-name {
      display: block;
      font-size: var(--admin-font-size-sm);
      font-weight: 600;
      color: var(--admin-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .pack-sales {
      font-size: var(--admin-font-size-xs);
      color: var(--admin-text-muted);
    }
    
    .pack-bar {
      flex: 2;
      height: 8px;
      background: var(--admin-border);
      border-radius: var(--admin-radius);
      overflow: hidden;
    }
    
    .bar-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--admin-accent), var(--admin-accent-2));
      border-radius: var(--admin-radius);
      transition: width var(--admin-transition);
    }
    
    .pack-revenue {
      font-size: var(--admin-font-size-sm);
      font-weight: 600;
      color: var(--admin-text);
      white-space: nowrap;
    }
    
    /* Dernières commandes et Avis récents */
    .recent-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--admin-space-lg);
    }
    
    @media (max-width: 900px) {
      .recent-grid {
        grid-template-columns: 1fr;
      }
    }
    
    .card {
      background: var(--admin-surface);
      border-radius: var(--admin-radius-lg);
      padding: var(--admin-space-lg);
      border: 1px solid var(--admin-border);
    }
    
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--admin-space-md);
    }
    
    .section-header h3 {
      font-size: var(--admin-font-size-lg);
      font-weight: 600;
      color: var(--admin-text);
      margin: 0;
    }
    
    .view-all-link {
      font-size: var(--admin-font-size-sm);
      color: var(--admin-accent);
      text-decoration: none;
      font-weight: 500;
      transition: color var(--admin-transition);
    }
    
    .view-all-link:hover {
      color: var(--admin-accent-2);
    }
    
    .recent-orders-list,
    .recent-reviews-list {
      display: flex;
      flex-direction: column;
      gap: var(--admin-space-md);
    }
    
    .recent-order-item,
    .recent-review-item {
      display: flex;
      align-items: center;
      gap: var(--admin-space-md);
      padding: var(--admin-space-md);
      background: var(--admin-surface-2);
      border-radius: var(--admin-radius);
    }
    
    .order-avatar,
    .review-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--admin-accent-gradient);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .avatar-text {
      font-size: var(--admin-font-size-xs);
      font-weight: 700;
      color: var(--admin-text-inverse);
    }
    
    .order-details {
      flex: 1;
      min-width: 0;
    }
    
    .order-customer,
    .review-user {
      display: block;
      font-size: var(--admin-font-size-sm);
      font-weight: 600;
      color: var(--admin-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .order-total {
      font-size: var(--admin-font-size-xs);
      color: var(--admin-text-muted);
    }
    
    .order-status {
      flex-shrink: 0;
    }
    
    .order-date,
    .review-date {
      font-size: var(--admin-font-size-xs);
      color: var(--admin-text-muted);
      white-space: nowrap;
    }
    
    .review-details {
      flex: 1;
      min-width: 0;
    }
    
    .review-header {
      display: flex;
      flex-wrap: wrap;
      gap: var(--admin-space-xs);
      margin-bottom: var(--admin-space-xs);
    }
    
    .review-pack {
      font-size: var(--admin-font-size-xs);
      color: var(--admin-text-muted);
    }

    .reply-btn {
      margin-left: auto;
    }

    .review-rating {
      margin-bottom: var(--admin-space-xs);
    }
    
    .review-comment {
      font-size: var(--admin-font-size-sm);
      color: var(--admin-text-muted);
      margin-bottom: var(--admin-space-xs);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    
    /* Empty and error states */
    .empty-state,
    .error-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--admin-space-xl);
      text-align: center;
      color: var(--admin-text-muted);
      background: var(--admin-surface-2);
      border-radius: var(--admin-radius);
      margin: var(--admin-space-md) 0;
    }
    
    .error-state {
      color: var(--admin-danger);
    }
    
    .error-state button {
      margin-top: var(--admin-space-md);
    }

    /* Badges de statut : pastille ronde + fond à 15% d'opacité, texte couleur pleine */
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
    app-badge ::ng-deep .badge.success {
      background: color-mix(in srgb, var(--admin-success) 15%, transparent);
      color: var(--admin-success);
    }
    app-badge ::ng-deep .badge.warning {
      background: color-mix(in srgb, var(--admin-warning) 15%, transparent);
      color: var(--admin-warning);
    }

    /* Avatars : initiale blanche et grasse, centrée dans un cercle de 36px
       (la couleur de fond est posée en inline via avatarColor(email)) */
    .order-avatar,
    .review-avatar {
      background: var(--admin-accent);
    }
    .avatar-text {
      color: #fff;
      font-weight: 700;
    }

    /* Dates relatives : petit texte gris avec icône d'horloge */
    .date-cell {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: var(--admin-font-size-xs);
      color: var(--admin-text-muted);
      white-space: nowrap;
    }
    .clock-icon {
      width: 12px;
      height: 12px;
      flex-shrink: 0;
    }

    /* Lift au survol des cartes de contenu */
    .chart-card,
    .card {
      transition: transform var(--admin-transition), box-shadow var(--admin-transition);
    }
    .chart-card:hover,
    .card:hover {
      transform: translateY(-2px);
      box-shadow: var(--admin-shadow-md);
    }

    /* Animations d'entrée (désactivées si prefers-reduced-motion) */
    @media (prefers-reduced-motion: no-preference) {
      .stat-card {
        animation: dashFadeIn 0.5s ease backwards;
      }
      .stats-grid .stat-card:nth-child(2) { animation-delay: 60ms; }
      .stats-grid .stat-card:nth-child(3) { animation-delay: 120ms; }
      .stats-grid .stat-card:nth-child(4) { animation-delay: 180ms; }
      .top-pack-item,
      .recent-order-item,
      .recent-review-item {
        animation: slideIn 0.4s ease backwards;
      }
      .bar-fill {
        animation: barGrow 0.8s ease-out backwards;
      }
    }
    @keyframes dashFadeIn {
      from { opacity: 0; transform: translateY(10px); }
    }
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(-10px); }
    }
    @keyframes barGrow {
      from { width: 0; }
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .dashboard {
        padding: var(--admin-space-md);
      }
      
      .recent-order-item,
      .recent-review-item {
        flex-wrap: wrap;
      }
      
      .order-status,
      .order-date,
      .review-date {
        margin-top: var(--admin-space-xs);
      }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly authService = inject(AuthService);
  private readonly translate = inject(TranslateService);
  
  loading = signal(true);
  error = signal<string | null>(null);
  stats = signal<DashboardStats | null>(null);
  adminStats = signal<AdminStats | null>(null);
  period = signal<'7d' | '30d' | '12m'>('30d');
  recentOrders = signal<AdminOrderView[]>([]);
  recentReviews = signal<AdminReviewView[]>([]);
  // Avis en cours de réponse (pop-up partagé avec la page Avis)
  replyReview = signal<AdminReviewView | null>(null);
  // Erreurs par bloc : une erreur sur les commandes/avis ne doit jamais vider les cartes
  ordersError = signal<string | null>(null);
  reviewsError = signal<string | null>(null);
  
  // Données pour le graphique
  revenueChartData = signal<any>(null);
  revenueChartOptions: any;
  
  // Respect prefers-reduced-motion
  prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    this.setupChartOptions();
  }

  ngOnInit(): void {
    // Chaque bloc se charge indépendamment : une erreur sur l'un ne doit pas
    // empêcher ni vider les autres (cartes, graphique, commandes, avis).
    void this.loadStats();
    void this.loadRecentOrders();
    void this.loadRecentReviews();
  }

  async loadStats(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    
    try {
      // Charger les stats avec la période
      const statsData = await this.adminService.getAdminStats(this.period()).toPromise();
      
      if (!statsData) {
        throw new Error('No data received');
      }
      
      this.adminStats.set(statsData);
      
      // Adapter au format DashboardStats attendu par le template
      // Le backend retourne {totalRevenue, totalOrders, totalUsers, totalPacks, previousPeriod, series, topPacks}
      this.stats.set({
        totalRevenue: statsData.totalRevenue,
        totalOrders: statsData.totalOrders,
        totalUsers: statsData.totalUsers,
        totalPacks: statsData.totalPacks,
        pendingOrders: 0,
        activePacks: statsData.totalPacks,
        newUsersLast30Days: 0,
        revenueLast30Days: statsData.totalRevenue,
        previousPeriod: statsData.previousPeriod
      });
      
      this.updateChartData();
      
    } catch (err: any) {
      console.error('Error loading dashboard stats:', err);
      const errorMsg = err.message || 'Erreur de chargement';
      this.translate.get('admin.dashboard.load_error', { error: errorMsg }).subscribe(translated => {
        this.error.set(translated);
      });
    } finally {
      this.loading.set(false);
    }
  }

  async loadRecentOrders(): Promise<void> {
    this.ordersError.set(null);
    try {
      const orders = await this.adminService.getRecentOrders(5).toPromise();
      this.recentOrders.set(orders || []);
    } catch (err: any) {
      console.error('Error loading recent orders:', err);
      this.ordersError.set(this.translate.instant('admin.dashboard.load_error'));
    }
  }

  async loadRecentReviews(): Promise<void> {
    this.reviewsError.set(null);
    try {
      // GET /api/admin/reviews, puis on garde les 3 plus récents (pas d'endpoint /pending côté back)
      const reviews = await this.adminService.getRecentReviews(3).toPromise();
      this.recentReviews.set(reviews || []);
    } catch (err: any) {
      console.error('Error loading recent reviews:', err);
      this.reviewsError.set(this.translate.instant('admin.dashboard.load_error'));
    }
  }

  openReply(review: AdminReviewView): void {
    this.replyReview.set(review);
  }

  onReplySaved(updated: AdminReviewView): void {
    this.recentReviews.update(list => list.map(r => (r.id === updated.id ? { ...r, ...updated } : r)));
    this.replyReview.set(null);
  }

  async changePeriod(period: '7d' | '30d' | '12m'): Promise<void> {
    this.period.set(period);
    await this.loadStats();
  }

  private setupChartOptions(): void {
    this.revenueChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: this.prefersReducedMotion ? false : { duration: 900, easing: 'easeOutQuart' },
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
            color: 'rgba(100, 116, 139, 0.12)'
          },
          ticks: {
            color: this.cssVar('--admin-text-muted', '#64748b'),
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
            color: this.cssVar('--admin-text-muted', '#64748b')
          }
        },
        x: {
          grid: {
            color: 'rgba(100, 116, 139, 0.12)'
          },
          ticks: {
            color: this.cssVar('--admin-text-muted', '#64748b')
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
    };
  }

  private updateChartData(): void {
    const seriesData = this.adminStats()?.series || [];

    const labels = seriesData.map(s => this.formatSeriesLabel(s.label));
    const revenueData = seriesData.map(s => s.revenue);
    const ordersData = seriesData.map(s => s.orders);

    const accent = this.cssVar('--admin-accent', '#6366f1');
    const accent2 = this.cssVar('--admin-accent-2', '#06b6d4');

    this.revenueChartData.set({
      labels: labels,
      datasets: [
        {
          label: this.translate.instant('admin.dashboard.revenue'),
          data: revenueData,
          type: 'line',
          borderColor: accent,
          backgroundColor: accent + '33',
          fill: true,
          tension: 0.4,
          yAxisID: 'y',
          borderWidth: 3,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: accent
        },
        {
          label: this.translate.instant('admin.dashboard.orders_label'),
          data: ordersData,
          type: 'bar',
          backgroundColor: accent2 + '99',
          borderColor: accent2,
          borderWidth: 1,
          yAxisID: 'y1'
        }
      ]
    });
  }

  /** "2026-11-29" -> "01 nov." ; "2026-12" (période 12m) -> "nov. 2026" */
  private formatSeriesLabel(label: string): string {
    const lang = (this.translate.currentLang || 'fr').split('-')[0];
    const locale = lang === 'en' ? 'en-US' : lang === 'ar' ? 'ar-EG' : 'fr-FR';
    const parts = label.split('-').map(Number);
    if (this.period() === '12m' || parts.length === 2) {
      return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' })
        .format(new Date(Date.UTC(parts[0], parts[1] - 1, 1)));
    }
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' })
      .format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
  }

  /** Lit une variable CSS du thème (les canvas Chart.js ne résolvent pas var()) */
  private cssVar(name: string, fallback: string): string {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  /** Couleur de pastille d'avatar dérivée de l'email (hash -> teinte HSL) */
  avatarColor(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  // Variations calculées à partir de previousPeriod
  revenueVariation = computed(() => {
    const statsData = this.stats();
    if (!statsData || !statsData.previousPeriod) return null;
    const current = statsData.totalRevenue;
    const previous = statsData.previousPeriod.revenue;
    if (previous === 0) return null;
    const variation = ((current - previous) / previous) * 100;
    return {
      value: Math.abs(variation),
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
      isIncrease: variation > 0
    };
  });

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

  getBarWidth(value: number): number {
    const topPacks = this.adminStats()?.topPacks || [];
    if (topPacks.length === 0) return 0;
    const max = Math.max(...topPacks.map(p => p.salesCount));
    return (value / max) * 100;
  }

  getInitial(email: string): string {
    return email ? email.charAt(0).toUpperCase() : '?';
  }
}
