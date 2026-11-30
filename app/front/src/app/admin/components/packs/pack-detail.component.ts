import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminService, PackAdminView, PackStats, AdminOrderView, AdminReviewView } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { Chart, registerables } from 'chart.js';
import { PackFormComponent } from './pack-form.component';
import { ConfirmationDialogComponent } from '../shared/confirmation-dialog.component';

Chart.register(...registerables);

@Component({
  selector: 'app-pack-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatProgressSpinnerModule,
    MatChipModule,
    TranslateModule,
    RouterLink
  ],
  template: `
    <div class="detail-container">
      <!-- Breadcrumb -->
      <nav class="breadcrumb">
        <button mat-button routerLink="/admin/packs">
          <mat-icon>arrow_back</mat-icon>
          <span>{{ 'admin.all_packs' | translate }}</span>
        </button>
        <span class="breadcrumb-separator">/</span>
        <span class="breadcrumb-current">{{ pack()?.nom }}</span>
      </nav>
      
      <!-- Loading -->
      <div *ngIf="loading()" class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>{{ 'admin.loading' | translate }}</p>
      </div>
      
      <!-- Content -->
      <div *ngIf="!loading() && pack()" class="detail-content">
        
        <!-- Header -->
        <div class="detail-header">
          <div class="pack-header-info">
            <img [src]="pack()?.image" [alt]="pack()?.nom" class="pack-image" />
            <div class="pack-info">
              <div class="pack-name-row">
                <h1>{{ pack()?.nom }}</h1>
                <span class="pack-slug">{{ pack()?.slug }}</span>
              </div>
              <div class="pack-meta">
                <span class="category-chip" [style.backgroundColor]="getCategoryColor()">
                  {{ pack()?.categorie }}
                </span>
                <span class="status-chip" [class.active="pack()?.isActive" [class.inactive="!pack()?.isActive">
                  {{ pack()?.isActive ? ('admin.active' | translate) : ('admin.inactive' | translate) }}
                </span>
                <span class="created-date">
                  <mat-icon>calendar_today</mat-icon>
                  {{ pack()?.createdAt | date:'mediumDate' }}
                </span>
              </div>
            </div>
          </div>
          
          <div class="header-actions">
            <button mat-raised-button color="primary" (click)="openEditDialog()">
              <mat-icon>edit</mat-icon>
              <span>{{ 'admin.edit' | translate }}</span>
            </button>
            <button
              mat-raised-button
              [color]="pack()?.isActive ? 'warn' : 'primary'"
              (click)="toggleActive()"
            >
              <mat-icon>{{ pack()?.isActive ? 'pause_circle' : 'play_circle' }}</mat-icon>
              <span>{{ pack()?.isActive ? ('admin.deactivate' | translate) : ('admin.activate' | translate) }}</span>
            </button>
            <button mat-raised-button color="warn" (click)="confirmDelete()">
              <mat-icon>delete</mat-icon>
              <span>{{ 'admin.delete' | translate }}</span>
            </button>
          </div>
        </div>
        
        <!-- Tabs -->
        <mat-tab-group mat-align-tabs="start" class="detail-tabs">
          
          <!-- Overview -->
          <mat-tab label="{{ 'admin.overview' | translate }}">
            <div class="tab-content">
              <div class="stats-grid">
                <mat-card class="stat-card">
                  <div class="stat-header">
                    <mat-icon class="stat-icon">paid</mat-icon>
                    <span class="stat-label">{{ 'admin.price' | translate }}</span>
                  </div>
                  <div class="stat-value">{{ pack()?.prix | currency:'€':'symbol':'1.0-2' }}</div>
                </mat-card>
                
                <mat-card class="stat-card">
                  <div class="stat-header">
                    <mat-icon class="stat-icon">shopping_cart</mat-icon>
                    <span class="stat-label">{{ 'admin.sales' | translate }}</span>
                  </div>
                  <div class="stat-value">{{ packStats()?.salesCount | number:'1.0-0' }}</div>
                </mat-card>
                
                <mat-card class="stat-card">
                  <div class="stat-header">
                    <mat-icon class="stat-icon">paid</mat-icon>
                    <span class="stat-label">{{ 'admin.revenue' | translate }}</span>
                  </div>
                  <div class="stat-value">{{ packStats()?.revenue | currency:'€':'symbol':'1.0-0' }}</div>
                </mat-card>
                
                <mat-card class="stat-card">
                  <div class="stat-header">
                    <mat-icon class="stat-icon">star</mat-icon>
                    <span class="stat-label">{{ 'admin.rating' | translate }}</span>
                  </div>
                  <div class="stat-value">
                    <div class="rating-display">
                      <mat-icon class="star-icon" *ngFor="let star of [1,2,3,4,5]">
                        {{ star <= Math.floor(packStats()?.ratingAverage || 0) ? 'star' : 
                           star <= Math.ceil(packStats()?.ratingAverage || 0) ? 'star_half' : 'star_border' }}
                      </mat-icon>
                      <span>{{ packStats()?.ratingAverage | number:'1.1-2' }}</span>
                    </div>
                    <div class="review-count">{{ packStats()?.reviewCount | number:'1.0-0' }} {{ 'admin.reviews' | translate }}</div>
                  </div>
                </mat-card>
                
                <mat-card class="stat-card">
                  <div class="stat-header">
                    <mat-icon class="stat-icon">shopping_basket</mat-icon>
                    <span class="stat-label">{{ 'admin.in_cart' | translate }}</span>
                  </div>
                  <div class="stat-value">{{ packStats()?.inCartCount | number:'1.0-0' }}</div>
                </mat-card>
                
                <mat-card class="stat-card">
                  <div class="stat-header">
                    <mat-icon class="stat-icon">favorite</mat-icon>
                    <span class="stat-label">{{ 'admin.wishlist' | translate }}</span>
                  </div>
                  <div class="stat-value">{{ packStats()?.wishlistCount | number:'1.0-0' }}</div>
                </mat-card>
              </div>
              
              <!-- Description -->
              <mat-card class="description-card">
                <div class="card-header">
                  <h3>{{ 'admin.description' | translate }}</h3>
                </div>
                <div class="card-content">
                  <p>{{ pack()?.description || ('admin.no_description' | translate) }}</p>
                </div>
              </mat-card>
            </div>
          </mat-tab>
          
          <!-- Sales & Orders -->
          <mat-tab label="{{ 'admin.orders' | translate }} ({{ orders().length }})">
            <div class="tab-content">
              <div *ngIf="orders().length === 0" class="empty-state">
                <mat-icon>shopping_cart</mat-icon>
                <h3>{{ 'admin.no_orders' | translate }}</h3>
                <p>{{ 'admin.no_orders_description' | translate }}</p>
              </div>
              
              <div *ngIf="orders().length > 0" class="orders-list">
                <mat-card *ngFor="let order of orders()" class="order-card">
                  <div class="order-header">
                    <span class="order-id">#{{ order.id }}</span>
                    <span class="order-date">{{ order.createdAt | date:'mediumDate' }}</span>
                    <span class="order-status" [class.pending="order.status === 'PENDING'" [class.paid="order.status === 'PAID'"]>
                      {{ order.status | translate }}
                    </span>
                  </div>
                  <div class="order-user">
                    <mat-icon>person</mat-icon>
                    <span>{{ order.userEmail }}</span>
                  </div>
                  <div class="order-items">
                    <div *ngFor="let item of order.items" class="order-item">
                      <span class="item-quantity">{{ item.quantity }}x</span>
                      <span class="item-name">{{ item.packName }}</span>
                      <span class="item-price">{{ item.prix * item.quantity | currency:'€':'symbol':'1.0-2' }}</span>
                    </div>
                  </div>
                  <div class="order-total">
                    <span>{{ 'admin.total' | translate }}:</span>
                    <span>{{ order.total | currency:'€':'symbol':'1.0-2' }}</span>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <!-- Reviews -->
          <mat-tab label="{{ 'admin.reviews' | translate }} ({{ reviews().length }})">
            <div class="tab-content">
              <div *ngIf="reviews().length === 0" class="empty-state">
                <mat-icon>star_rate</mat-icon>
                <h3>{{ 'admin.no_reviews' | translate }}</h3>
                <p>{{ 'admin.no_reviews_description' | translate }}</p>
              </div>
              
              <div *ngIf="reviews().length > 0" class="reviews-list">
                <mat-card *ngFor="let review of reviews()" class="review-card">
                  <div class="review-header">
                    <div class="review-user">
                      <mat-icon>person</mat-icon>
                      <span>{{ review.userEmail }}</span>
                    </div>
                    <div class="review-rating">
                      <mat-icon class="star-icon" *ngFor="let star of [1,2,3,4,5]">
                        {{ star <= review.rating ? 'star' : 'star_border' }}
                      </mat-icon>
                      <span>{{ review.rating | number:'1.0-0' }}</span>
                    </div>
                    <span class="review-date">{{ review.createdAt | date:'mediumDate' }}</span>
                  </div>
                  <div class="review-comment">
                    <p>{{ review.comment || ('admin.no_comment' | translate) }}</p>
                  </div>
                  <div *ngIf="review.adminReply" class="review-reply">
                    <div class="reply-header">
                      <mat-icon>admin_panel_settings</mat-icon>
                      <span>{{ 'admin.admin_reply' | translate }}</span>
                      <span class="reply-date">{{ review.repliedAt | date:'mediumDate' }}</span>
                    </div>
                    <p>{{ review.adminReply }}</p>
                  </div>
                  <div *ngIf="!review.adminReply" class="review-actions">
                    <button mat-button color="primary" (click)="openReplyDialog(review)">
                      <mat-icon>reply</mat-icon>
                      <span>{{ 'admin.reply' | translate }}</span>
                    </button>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
          
          <!-- Sales Chart -->
          <mat-tab label="{{ 'admin.sales_chart' | translate }}">
            <div class="tab-content">
              <mat-card class="chart-card">
                <div class="chart-header">
                  <h3>{{ 'admin.sales_history' | translate }}</h3>
                </div>
                <div class="chart-container">
                  <canvas #salesChart></canvas>
                </div>
              </mat-card>
            </div>
          </mat-tab>
          
        </mat-tab-group>
        
      </div>
    </div>
  `,
  styles: [`
    .detail-container {
      max-width: 100%;
      padding: 0;
    }
    
    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 20px;
      color: #7f8c8d;
    }
    
    .breadcrumb button {
      color: #3498db;
      font-size: 14px;
    }
    
    .breadcrumb-separator {
      color: #7f8c8d;
    }
    
    .breadcrumb-current {
      color: #2c3e50;
      font-weight: 500;
    }
    
    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
      gap: 24px;
    }
    
    .pack-header-info {
      display: flex;
      gap: 24px;
      align-items: flex-start;
    }
    
    .pack-image {
      width: 120px;
      height: 120px;
      border-radius: 12px;
      object-fit: cover;
      border: 2px solid #e0e0e0;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
    
    .pack-info {
      flex: 1;
    }
    
    .pack-name-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 8px;
    }
    
    .pack-name-row h1 {
      font-size: 24px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .pack-slug {
      font-size: 14px;
      color: #7f8c8d;
    }
    
    .pack-meta {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    
    .category-chip {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
      color: white;
    }
    
    .status-chip {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }
    
    .status-chip.active {
      background: #d4edda;
      color: #155724;
    }
    
    .status-chip.inactive {
      background: #f8d7da;
      color: #721c24;
    }
    
    .created-date {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .created-date mat-icon {
      font-size: 14px;
    }
    
    .header-actions {
      display: flex;
      gap: 12px;
      flex-shrink: 0;
    }
    
    .header-actions button {
      border-radius: 8px;
    }
    
    .detail-tabs {
      margin-top: 16px;
    }
    
    .tab-content {
      padding: 20px 0;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    
    .stat-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      padding: 16px;
    }
    
    .stat-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    
    .stat-icon {
      font-size: 18px;
      color: #3498db;
    }
    
    .stat-label {
      font-size: 13px;
      color: #7f8c8d;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .stat-value {
      font-size: 24px;
      font-weight: 700;
      color: #2c3e50;
    }
    
    .rating-display {
      display: flex;
      align-items: center;
      gap: 4px;
      justify-content: center;
    }
    
    .rating-display .star-icon {
      font-size: 18px;
      color: #f39c12;
    }
    
    .rating-display span {
      font-size: 16px;
      color: #2c3e50;
    }
    
    .review-count {
      font-size: 12px;
      color: #7f8c8d;
      margin-top: 4px;
    }
    
    .description-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .card-header {
      padding: 16px 20px;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .card-header h3 {
      font-size: 16px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .card-content {
      padding: 16px 20px;
    }
    
    .card-content p {
      margin: 0;
      line-height: 1.6;
      color: #2c3e50;
      white-space: pre-line;
    }
    
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px;
      text-align: center;
    }
    
    .empty-state mat-icon {
      font-size: 48px;
      color: #bdc3c7;
      margin-bottom: 12px;
    }
    
    .empty-state h3 {
      font-size: 16px;
      color: #2c3e50;
      margin: 0 0 8px 0;
    }
    
    .empty-state p {
      color: #7f8c8d;
      margin: 0;
    }
    
    .orders-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    
    .order-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .order-header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 20px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }
    
    .order-id {
      font-size: 14px;
      font-weight: 600;
      color: #3498db;
    }
    
    .order-date {
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .order-status {
      margin-left: auto;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .order-status.pending {
      background: #fff3cd;
      color: #856404;
    }
    
    .order-status.paid {
      background: #d4edda;
      color: #155724;
    }
    
    .order-user {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px;
      font-size: 14px;
      color: #2c3e50;
    }
    
    .order-user mat-icon {
      color: #7f8c8d;
    }
    
    .order-items {
      padding: 0 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    
    .order-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: #2c3e50;
    }
    
    .item-quantity {
      color: #7f8c8d;
    }
    
    .item-name {
      flex: 1;
    }
    
    .item-price {
      color: #27ae60;
      font-weight: 500;
    }
    
    .order-total {
      display: flex;
      justify-content: space-between;
      padding: 12px 20px;
      background: #f8f9fa;
      border-radius: 0 0 12px 12px;
      font-weight: 600;
      color: #2c3e50;
    }
    
    .reviews-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    
    .review-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .review-header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 20px;
      border-bottom: 1px solid #e0e0e0;
      background: #f8f9fa;
    }
    
    .review-user {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: #2c3e50;
    }
    
    .review-user mat-icon {
      color: #7f8c8d;
    }
    
    .review-rating {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    
    .review-rating .star-icon {
      font-size: 16px;
      color: #f39c12;
    }
    
    .review-rating span {
      font-size: 13px;
      color: #2c3e50;
    }
    
    .review-date {
      margin-left: auto;
      font-size: 12px;
      color: #7f8c8d;
    }
    
    .review-comment {
      padding: 16px 20px;
    }
    
    .review-comment p {
      margin: 0;
      line-height: 1.6;
      color: #2c3e50;
    }
    
    .review-reply {
      padding: 12px 20px;
      background: #f0f8ff;
      border-radius: 0 0 12px 12px;
    }
    
    .reply-header {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: #2c3e50;
      margin-bottom: 8px;
    }
    
    .reply-header mat-icon {
      font-size: 16px;
      color: #3498db;
    }
    
    .reply-date {
      margin-left: auto;
      color: #7f8c8d;
    }
    
    .review-reply p {
      margin: 0;
      line-height: 1.5;
      color: #2c3e50;
      padding-left: 28px;
    }
    
    .review-actions {
      padding: 12px 20px;
      background: #f8f9fa;
      border-radius: 0 0 12px 12px;
    }
    
    .review-actions button {
      border-radius: 8px;
    }
    
    .chart-card {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .chart-header {
      padding: 16px 20px;
      border-bottom: 1px solid #e0e0e0;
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
      padding: 16px 20px;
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
    
    mat-icon {
      vertical-align: middle;
    }
    
    mat-tab {
      font-size: 14px;
    }
    
    .mat-tab-group {
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    }
    
    .mat-tab-body-content {
      padding: 0;
    }
    
    .star-icon {
      font-size: 16px;
      color: #f39c12;
    }
  `]
})
export class PackDetailComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  
  pack = signal<PackAdminView | null>(null);
  packStats = signal<PackStats | null>(null);
  orders = signal<AdminOrderView[]>([]);
  reviews = signal<AdminReviewView[]>([]);
  loading = signal(true);
  
  private salesChart: Chart | null = null;
  
  ngOnInit(): void {
    const packId = Number(this.route.snapshot.paramMap.get('id'));
    if (!packId) {
      this.router.navigate(['/admin/packs']);
      return;
    }
    
    this.loadData(packId);
  }
  
  private loadData(packId: number): void {
    this.loading.set(true);
    
    // Load pack
    this.adminService.getAllPacksAdmin().subscribe(packs => {
      const foundPack = packs.find(p => p.id === packId);
      if (foundPack) {
        this.pack.set(foundPack);
        this.loadPackStats(packId);
        this.loadOrders(packId);
        this.loadReviews(packId);
      } else {
        this.loading.set(false);
        this.router.navigate(['/admin/packs']);
      }
    });
  }
  
  private loadPackStats(packId: number): void {
    this.adminService.getPackStats(packId).subscribe({
      next: (stats) => {
        this.packStats.set(stats);
        this.initChart();
      },
      error: (err) => {
        console.error('Error loading pack stats:', err);
      }
    });
  }
  
  private loadOrders(packId: number): void {
    this.adminService.adminOrders().subscribe({
      next: (allOrders) => {
        const packOrders = allOrders.filter(order =>
          order.items.some(item => item.packSlug === this.pack()?.slug)
        );
        this.orders.set(packOrders);
      },
      error: (err) => {
        console.error('Error loading orders:', err);
      }
    });
  }
  
  private loadReviews(packId: number): void {
    this.adminService.adminReviews().subscribe({
      next: (allReviews) => {
        const packReviews = allReviews.filter(review =>
          review.packSlug === this.pack()?.slug
        );
        this.reviews.set(packReviews);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading reviews:', err);
        this.loading.set(false);
      }
    });
  }
  
  getCategoryColor(): string {
    const categories = ['Games', 'Art', 'Music', 'Books', 'Movies', 'Software', 'Other'];
    const colors = ['#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6', '#1abc9c', '#7f8c8d'];
    const category = this.pack()?.categorie || '';
    const index = categories.indexOf(category);
    return colors[index % colors.length];
  }
  
  openEditDialog(): void {
    const pack = this.pack();
    if (!pack) return;
    
    const dialogRef = this.dialog.open(PackFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      data: { 
        title: 'Edit Pack',
        pack: { ...pack }
      },
      disableClose: true
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.ngOnInit();
        this.snackBar.open('Pack updated successfully', 'Close', { duration: 3000 });
      }
    });
  }
  
  toggleActive(): void {
    const pack = this.pack();
    if (!pack) return;
    
    const newStatus = !pack.isActive;
    this.adminService.togglePackActive(pack.id, newStatus).subscribe({
      next: () => {
        this.pack.update(p => p ? { ...p, isActive: newStatus } : null);
        this.snackBar.open(
          `Pack ${newStatus ? 'activated' : 'deactivated'} successfully`,
          'Close',
          { duration: 3000 }
        );
      },
      error: (err) => {
        console.error('Error toggling pack active:', err);
        this.snackBar.open('Failed to update pack status', 'Close', { duration: 5000 });
      }
    });
  }
  
  confirmDelete(): void {
    const pack = this.pack();
    if (!pack) return;
    
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      maxWidth: '90vw',
      data: {
        title: 'Delete Pack',
        message: `Are you sure you want to delete "${pack.nom}"? This action cannot be undone. All associated orders and reviews will be affected. Notifications will be sent to users who purchased this pack.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        color: 'warn'
      }
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.deletePack();
      }
    });
  }
  
  deletePack(): void {
    const pack = this.pack();
    if (!pack) return;
    
    this.adminService.deletePack(pack.id).subscribe({
      next: () => {
        this.snackBar.open(
          'Pack deleted successfully. Notifications sent to affected users.',
          'Close',
          { duration: 5000 }
        );
        this.router.navigate(['/admin/packs']);
      },
      error: (err) => {
        console.error('Error deleting pack:', err);
        this.snackBar.open('Failed to delete pack', 'Close', { duration: 5000 });
      }
    });
  }
  
  openReplyDialog(review: AdminReviewView): void {
    // In a real implementation, this would open a dialog to reply to the review
    console.log('Opening reply dialog for review:', review.id);
  }
  
  private initChart(): void {
    // In a real implementation, this would create a sales chart
    // For now, we'll just log that the chart is being initialized
  }
}
