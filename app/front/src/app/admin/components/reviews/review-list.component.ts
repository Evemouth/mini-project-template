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
import { AdminService, AdminReviewView } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { ConfirmationDialogComponent } from '../shared/confirmation-dialog.component';

@Component({
  selector: 'app-review-list',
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
    <div class="reviews-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">star_rate</mat-icon>
          <h1>{{ 'admin.reviews' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="accent" (click)="exportReviews()">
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
              placeholder="{{ 'admin.search_reviews' | translate }}"
            />
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="rating-filter">
            <mat-label>{{ 'admin.min_rating' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="minRating" (change)="applyFilter()">
              <option value="0">{{ 'admin.all' | translate }}</option>
              <option value="1">1+</option>
              <option value="2">2+</option>
              <option value="3">3+</option>
              <option value="4">4+</option>
              <option value="5">5</option>
            </select>
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="status-filter">
            <mat-label>{{ 'admin.status' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="selectedStatus" (change)="applyFilter()">
              <option value="">{{ 'admin.all' | translate }}</option>
              <option value="pending">{{ 'admin.pending' | translate }}</option>
              <option value="replied">{{ 'admin.replied' | translate }}</option>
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
              <td mat-cell *matCellDef="let review">
                #{{ review.id }}
              </td>
            </ng-container>
            
            <!-- User -->
            <ng-container matColumnDef="userEmail">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.user' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                <div class="user-info">
                  <mat-icon>person</mat-icon>
                  <span>{{ review.userEmail }}</span>
                </div>
              </td>
            </ng-container>
            
            <!-- Pack -->
            <ng-container matColumnDef="packName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.pack' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                <div class="pack-info">
                  <span class="pack-name">{{ review.packName }}</span>
                  <span class="pack-slug">{{ review.packSlug }}</span>
                </div>
              </td>
            </ng-container>
            
            <!-- Rating -->
            <ng-container matColumnDef="rating">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.rating' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                <div class="rating-container">
                  <mat-icon class="star-icon" *ngFor="let star of [1,2,3,4,5]">
                    {{ star <= review.rating ? 'star' : 'star_border' }}
                  </mat-icon>
                  <span>{{ review.rating | number:'1.0-0' }}</span>
                </div>
              </td>
            </ng-container>
            
            <!-- Comment -->
            <ng-container matColumnDef="comment">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.comment' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                <div class="comment-cell">
                  {{ review.comment || ('admin.no_comment' | translate) }}
                </div>
              </td>
            </ng-container>
            
            <!-- Status -->
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.status' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                <span class="status-badge" [class.replied="review.adminReply" [class.pending="!review.adminReply">
                  {{ review.adminReply ? ('admin.replied' | translate) : ('admin.pending' | translate) }}
                </span>
              </td>
            </ng-container>
            
            <!-- Date -->
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.date' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                {{ review.createdAt | date:'shortDate' }}
              </td>
            </ng-container>
            
            <!-- Actions -->
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.actions' | translate }}
              </th>
              <td mat-cell *matCellDef="let review">
                <button
                  mat-icon-button
                  [matMenuTriggerFor]="menu"
                  class="action-button"
                >
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="viewReview(review)">
                    <mat-icon>visibility</mat-icon>
                    <span>{{ 'admin.view' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="openReplyDialog(review)" *ngIf="!review.adminReply">
                    <mat-icon>reply</mat-icon>
                    <span>{{ 'admin.reply' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="approveReview(review)" *ngIf="!review.adminReply">
                    <mat-icon>check</mat-icon>
                    <span>{{ 'admin.approve' | translate }}</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item color="warn" (click)="confirmDelete(review)">
                    <mat-icon>delete</mat-icon>
                    <span>{{ 'admin.delete' | translate }}</span>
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
        <mat-icon>star_rate</mat-icon>
        <h3>{{ 'admin.no_reviews' | translate }}</h3>
        <p>{{ 'admin.no_reviews_description' | translate }}</p>
      </div>
    </div>
  `,
  styles: [`
    .reviews-container {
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
    
    .rating-filter, .status-filter {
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
      align-items: center;
      gap: 8px;
    }
    
    .user-info mat-icon {
      color: #7f8c8d;
    }
    
    .pack-info {
      display: flex;
      flex-direction: column;
    }
    
    .pack-name {
      font-weight: 500;
      color: #2c3e50;
    }
    
    .pack-slug {
      font-size: 11px;
      color: #7f8c8d;
    }
    
    .rating-container {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    
    .star-icon {
      font-size: 18px;
      color: #f39c12;
    }
    
    .rating-container span {
      font-size: 14px;
      color: #2c3e50;
      margin-left: 4px;
    }
    
    .comment-cell {
      max-width: 300px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 13px;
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
    
    .status-badge.replied {
      background: #d4edda;
      color: #155724;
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
export class ReviewListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  displayedColumns: string[] = ['id', 'userEmail', 'packName', 'rating', 'comment', 'status', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<AdminReviewView>([]);
  
  reviews = signal<AdminReviewView[]>([]);
  loading = signal(true);
  
  searchQuery = '';
  minRating: number = 0;
  selectedStatus: string = '';
  
  ngOnInit(): void {
    this.loadReviews();
  }
  
  loadReviews(): void {
    this.loading.set(true);
    
    this.adminService.adminReviews().subscribe({
      next: (reviews) => {
        this.reviews.set(reviews);
        this.dataSource.data = reviews;
        this.loading.set(false);
        
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        }, 0);
      },
      error: (err) => {
        console.error('Error loading reviews:', err);
        this.snackBar.open('Failed to load reviews', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
  
  applyFilter(): void {
    let filteredData = [...this.reviews()];
    
    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filteredData = filteredData.filter(review =>
        review.userEmail.toLowerCase().includes(query) ||
        review.packName.toLowerCase().includes(query) ||
        review.packSlug.toLowerCase().includes(query) ||
        (review.comment && review.comment.toLowerCase().includes(query))
      );
    }
    
    // Filter by min rating
    if (this.minRating > 0) {
      filteredData = filteredData.filter(review => review.rating >= this.minRating);
    }
    
    // Filter by status
    if (this.selectedStatus) {
      const hasReply = this.selectedStatus === 'replied';
      filteredData = filteredData.filter(review => 
        review.adminReply ? true : false === hasReply
      );
    }
    
    this.dataSource.data = filteredData;
    
    if (this.paginator) {
      this.paginator.firstPage();
    }
  }
  
  viewReview(review: AdminReviewView): void {
    // In a real implementation, this would navigate to review details
    console.log('Viewing review:', review.id);
  }
  
  openReplyDialog(review: AdminReviewView): void {
    // In a real implementation, this would open a dialog to reply to the review
    console.log('Opening reply dialog for review:', review.id);
    this.snackBar.open('Reply dialog would open here', 'Close', { duration: 3000 });
  }
  
  approveReview(review: AdminReviewView): void {
    this.adminService.approveReview(review.id).subscribe({
      next: () => {
        this.loadReviews();
        this.snackBar.open('Review approved', 'Close', { duration: 3000 });
      },
      error: (err) => {
        console.error('Error approving review:', err);
        this.snackBar.open('Failed to approve review', 'Close', { duration: 5000 });
      }
    });
  }
  
  confirmDelete(review: AdminReviewView): void {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      maxWidth: '90vw',
      data: {
        title: 'Delete Review',
        message: `Are you sure you want to delete review #${review.id}? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        color: 'warn'
      }
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.deleteReview(review);
      }
    });
  }
  
  deleteReview(review: AdminReviewView): void {
    this.adminService.deleteReview(review.id).subscribe({
      next: () => {
        this.loadReviews();
        this.snackBar.open('Review deleted successfully', 'Close', { duration: 3000 });
      },
      error: (err) => {
        console.error('Error deleting review:', err);
        this.snackBar.open('Failed to delete review', 'Close', { duration: 5000 });
      }
    });
  }
  
  exportReviews(): void {
    // In a real implementation, this would export reviews to CSV
    this.snackBar.open('Export functionality would be implemented here', 'Close', { duration: 3000 });
  }
}
