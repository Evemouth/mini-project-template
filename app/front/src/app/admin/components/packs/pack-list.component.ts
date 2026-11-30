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
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatChipModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService, PackAdminView, PackStats } from '../../admin.service';
import { TranslateModule } from '@ngx-translate/core';
import { PackFormComponent } from './pack-form.component';
import { ConfirmationDialogComponent } from '../shared/confirmation-dialog.component';

@Component({
  selector: 'app-pack-list',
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
    MatMenuModule,
    MatDialogModule,
    MatChipModule,
    MatProgressSpinnerModule,
    TranslateModule,
    RouterLink,
    FormsModule
  ],
  template: `
    <div class="packs-container">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-title">
          <mat-icon class="title-icon">inventory_2</mat-icon>
          <h1>{{ 'admin.packs' | translate }}</h1>
        </div>
        <div class="header-actions">
          <button mat-raised-button color="primary" (click)="openAddDialog()">
            <mat-icon>add</mat-icon>
            <span>{{ 'admin.add_pack' | translate }}</span>
          </button>
          <button mat-raised-button color="accent" (click)="exportPacks()">
            <mat-icon>download</mat-icon>
            <span>{{ 'admin.export' | translate }}</span>
          </button>
        </div>
      </div>
      
      <!-- Search & Filters -->
      <mat-card class="filters-card">
        <div class="filters-content">
          <mat-form-field appearance="outline" class="search-field">
            <mat-icon matPrefix>search</mat-icon>
            <input
              matInput
              [(ngModel)]="searchQuery"
              (input)="applyFilter()"
              placeholder="{{ 'admin.search_packs' | translate }}"
            />
          </mat-form-field>
          
          <div class="filter-chips">
            <mat-chip
              *ngFor="let category of categories"
              [selected]="selectedCategory === category"
              (click)="filterByCategory(category)"
            >
              {{ category }}
            </mat-chip>
            <mat-chip
              [selected]="selectedCategory === null"
              (click)="filterByCategory(null)"
            >
              {{ 'admin.all' | translate }}
            </mat-chip>
          </div>
          
          <mat-form-field appearance="outline" class="status-filter">
            <mat-label>{{ 'admin.status' | translate }}</mat-label>
            <select matNativeControl [(ngModel)]="selectedStatus" (change)="applyFilter()">
              <option value="">{{ 'admin.all' | translate }}</option>
              <option value="true">{{ 'admin.active' | translate }}</option>
              <option value="false">{{ 'admin.inactive' | translate }}</option>
            </select>
          </mat-form-field>
        </div>
      </mat-card>
      
      <!-- Loading State -->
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
              <td mat-cell *matCellDef="let pack">
                #{{ pack.id }}
              </td>
            </ng-container>
            
            <!-- Image -->
            <ng-container matColumnDef="image">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.image' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                <img [src]="pack.image" [alt]="pack.nom" class="pack-image" />
              </td>
            </ng-container>
            
            <!-- Nom -->
            <ng-container matColumnDef="nom">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.name' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                <div class="pack-name">{{ pack.nom }}</div>
                <div class="pack-slug">{{ pack.slug }}</div>
              </td>
            </ng-container>
            
            <!-- Catégorie -->
            <ng-container matColumnDef="categorie">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.category' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                <span class="category-badge" [style.backgroundColor]="getCategoryColor(pack.categorie)">
                  {{ pack.categorie }}
                </span>
              </td>
            </ng-container>
            
            <!-- Prix -->
            <ng-container matColumnDef="prix">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.price' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                {{ pack.prix | currency:'€':'symbol':'1.0-2' }}
              </td>
            </ng-container>
            
            <!-- Ventes -->
            <ng-container matColumnDef="salesCount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.sales' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                {{ pack.salesCount | number:'1.0-0' }}
              </td>
            </ng-container>
            
            <!-- Note -->
            <ng-container matColumnDef="ratingAverage">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.rating' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                <div class="rating-container">
                  <mat-icon class="star-icon" *ngFor="let star of [1,2,3,4,5]">
                    {{ star <= Math.floor(pack.ratingAverage) ? 'star' : 
                       star <= Math.ceil(pack.ratingAverage) ? 'star_half' : 'star_border' }}
                  </mat-icon>
                  <span class="rating-value">{{ pack.ratingAverage | number:'1.1-2' }}</span>
                </div>
                <div class="review-count">{{ pack.reviewCount | number:'1.0-0' }} {{ 'admin.reviews' | translate }}</div>
              </td>
            </ng-container>
            
            <!-- Statut -->
            <ng-container matColumnDef="isActive">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.status' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                <span class="status-badge" [class.active="pack.isActive" [class.inactive="!pack.isActive">
                  {{ pack.isActive ? ('admin.active' | translate) : ('admin.inactive' | translate) }}
                </span>
              </td>
            </ng-container>
            
            <!-- Date -->
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>
                {{ 'admin.created_at' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                {{ pack.createdAt | date:'shortDate' }}
              </td>
            </ng-container>
            
            <!-- Actions -->
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>
                {{ 'admin.actions' | translate }}
              </th>
              <td mat-cell *matCellDef="let pack">
                <button
                  mat-icon-button
                  [matMenuTriggerFor]="menu"
                  class="action-button"
                >
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #menu="matMenu">
                  <button mat-menu-item (click)="viewDetails(pack)">
                    <mat-icon>visibility</mat-icon>
                    <span>{{ 'admin.view' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="openEditDialog(pack)">
                    <mat-icon>edit</mat-icon>
                    <span>{{ 'admin.edit' | translate }}</span>
                  </button>
                  <button mat-menu-item (click)="toggleActive(pack)">
                    <mat-icon>{{ pack.isActive ? 'pause_circle' : 'play_circle' }}</mat-icon>
                    <span>{{ pack.isActive ? ('admin.deactivate' | translate) : ('admin.activate' | translate) }}</span>
                  </button>
                  <mat-divider></mat-divider>
                  <button mat-menu-item color="warn" (click)="confirmDelete(pack)">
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
        <mat-icon>inventory_2</mat-icon>
        <h3>{{ 'admin.no_packs' | translate }}</h3>
        <p>{{ 'admin.no_packs_description' | translate }}</p>
        <button mat-raised-button color="primary" (click)="openAddDialog()">
          <mat-icon>add</mat-icon>
          <span>{{ 'admin.add_first_pack' | translate }}</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .packs-container {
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
      color: #2ecc71;
    }
    
    .page-title h1 {
      font-size: 24px;
      font-weight: 600;
      color: #2c3e50;
      margin: 0;
    }
    
    .header-actions {
      display: flex;
      gap: 12px;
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
    
    .filter-chips {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    
    .filter-chips mat-chip {
      cursor: pointer;
    }
    
    .status-filter {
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
    
    .pack-image {
      width: 40px;
      height: 40px;
      border-radius: 6px;
      object-fit: cover;
      border: 1px solid #e0e0e0;
    }
    
    .pack-name {
      font-weight: 500;
      color: #2c3e50;
    }
    
    .pack-slug {
      font-size: 11px;
      color: #7f8c8d;
    }
    
    .category-badge {
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
      color: white;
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
    
    .rating-container {
      display: flex;
      align-items: center;
      gap: 2px;
    }
    
    .star-icon {
      font-size: 16px;
      color: #f39c12;
    }
    
    .rating-value {
      font-size: 13px;
      color: #7f8c8d;
      margin-left: 4px;
    }
    
    .review-count {
      font-size: 11px;
      color: #7f8c8d;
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
      margin: 0 0 20px 0;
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
    
    mat-icon {
      vertical-align: middle;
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
export class PackListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  displayedColumns: string[] = ['id', 'image', 'nom', 'categorie', 'prix', 'salesCount', 'ratingAverage', 'isActive', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<PackAdminView>([]);
  
  packs = signal<PackAdminView[]>([]);
  loading = signal(true);
  
  searchQuery = '';
  selectedCategory: string | null = null;
  selectedStatus: string = '';
  
  categories: string[] = [];
  
  ngOnInit(): void {
    this.loadPacks();
  }
  
  loadPacks(): void {
    this.loading.set(true);
    
    this.adminService.getAllPacksAdmin().subscribe({
      next: (packs) => {
        this.packs.set(packs);
        this.dataSource.data = packs;
        this.extractCategories(packs);
        this.loading.set(false);
        
        setTimeout(() => {
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
        }, 0);
      },
      error: (err) => {
        console.error('Error loading packs:', err);
        this.snackBar.open('Failed to load packs', 'Close', { duration: 5000 });
        this.loading.set(false);
      }
    });
  }
  
  private extractCategories(packs: PackAdminView[]): void {
    const uniqueCategories = new Set<string>();
    packs.forEach(pack => uniqueCategories.add(pack.categorie));
    this.categories = Array.from(uniqueCategories).sort();
  }
  
  applyFilter(): void {
    let filteredData = [...this.packs()];
    
    // Filter by search query
    if (this.searchQuery) {
      const query = this.searchQuery.toLowerCase();
      filteredData = filteredData.filter(pack =>
        pack.nom.toLowerCase().includes(query) ||
        pack.slug.toLowerCase().includes(query) ||
        pack.description.toLowerCase().includes(query) ||
        pack.categorie.toLowerCase().includes(query)
      );
    }
    
    // Filter by category
    if (this.selectedCategory) {
      filteredData = filteredData.filter(pack => pack.categorie === this.selectedCategory);
    }
    
    // Filter by status
    if (this.selectedStatus) {
      const isActive = this.selectedStatus === 'true';
      filteredData = filteredData.filter(pack => pack.isActive === isActive);
    }
    
    this.dataSource.data = filteredData;
    
    if (this.paginator) {
      this.paginator.firstPage();
    }
  }
  
  filterByCategory(category: string | null): void {
    this.selectedCategory = category;
    this.applyFilter();
  }
  
  getCategoryColor(category: string): string {
    const colors = [
      '#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6',
      '#1abc9c', '#d35400', '#7f8c8d'
    ];
    const index = this.categories.indexOf(category);
    return colors[index % colors.length];
  }
  
  openAddDialog(): void {
    const dialogRef = this.dialog.open(PackFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      data: { title: 'Add New Pack' },
      disableClose: true
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadPacks();
        this.snackBar.open('Pack added successfully', 'Close', { duration: 3000 });
      }
    });
  }
  
  openEditDialog(pack: PackAdminView): void {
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
        this.loadPacks();
        this.snackBar.open('Pack updated successfully', 'Close', { duration: 3000 });
      }
    });
  }
  
  viewDetails(pack: PackAdminView): void {
    this.router.navigate(['/admin/packs', pack.id]);
  }
  
  toggleActive(pack: PackAdminView): void {
    const newStatus = !pack.isActive;
    const action = newStatus ? 'activate' : 'deactivate';
    
    this.adminService.togglePackActive(pack.id, newStatus).subscribe({
      next: () => {
        this.loadPacks();
        this.snackBar.open(
          `Pack ${action}d successfully`,
          'Close',
          { duration: 3000 }
        );
      },
      error: (err) => {
        console.error(`Error ${action}ing pack:`, err);
        this.snackBar.open(
          `Failed to ${action} pack`,
          'Close',
          { duration: 5000 }
        );
      }
    });
  }
  
  confirmDelete(pack: PackAdminView): void {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      maxWidth: '90vw',
      data: {
        title: 'Delete Pack',
        message: `Are you sure you want to delete "${pack.nom}"? This action cannot be undone. All associated orders and reviews will be affected.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        color: 'warn'
      }
    });
    
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.deletePack(pack);
      }
    });
  }
  
  deletePack(pack: PackAdminView): void {
    this.adminService.deletePack(pack.id).subscribe({
      next: () => {
        this.loadPacks();
        this.snackBar.open(
          'Pack deleted successfully. Notifications sent to affected users.',
          'Close',
          { duration: 5000 }
        );
      },
      error: (err) => {
        console.error('Error deleting pack:', err);
        this.snackBar.open(
          'Failed to delete pack',
          'Close',
          { duration: 5000 }
        );
      }
    });
  }
  
  exportPacks(): void {
    this.adminService.exportPacks().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `packs-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        this.snackBar.open('Packs exported successfully', 'Close', { duration: 3000 });
      },
      error: (err) => {
        console.error('Error exporting packs:', err);
        this.snackBar.open('Failed to export packs', 'Close', { duration: 5000 });
      }
    });
  }
}
