import { Component, inject, signal, OnInit, ViewChild, TemplateRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { AdminService, PackAdminView, PackStats } from '../../admin.service';
import { DataTableComponent, DataTableColumn, SortDirection } from '../shared/data-table.component';
import { ModalComponent } from '../shared/modal.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { BadgeComponent } from '../shared/badge.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { ToastService } from '../shared/toast.service';

@Component({
  selector: 'app-pack-list',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    FormsModule,
    DataTableComponent,
    ModalComponent,
    ConfirmDialogComponent,
    BadgeComponent,
    StarRatingComponent,
    SkeletonLoaderComponent
  ],
  template: `
    <div class="pack-list">
      <!-- En-tête -->
      <div class="pack-list-header">
        <div class="header-content">
          <h1>{{ 'admin.packs' | translate }}</h1>
          <p class="header-subtitle">{{ 'admin.manage_packs' | translate }}</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" (click)="openCreateModal()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span>{{ 'admin.add_pack' | translate }}</span>
          </button>
          
          <!-- Toggle vue tableau/carte -->
          <button 
            class="btn btn-secondary view-toggle"
            [class.active]="viewMode() === 'table'"
            (click)="toggleView('table')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <line x1="3" y1="9" x2="21" y2="9"/>
              <line x1="9" y1="21" x2="9" y2="21"/>
            </svg>
          </button>
          <button 
            class="btn btn-secondary view-toggle"
            [class.active]="viewMode() === 'grid'"
            (click)="toggleView('grid')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Filtres -->
      <div class="filters-panel">
        <div class="filter-group search-group">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input 
            type="text" 
            [(ngModel)]="searchQuery"
            [placeholder]="'admin.search_packs' | translate"
            (ngModelChange)="applyFilters()"
          />
        </div>
        
        <div class="filter-group">
          <select [(ngModel)]="tagFilter" (change)="applyFilters()">
            <option value="">{{ 'admin.all_categories' | translate }}</option>
            @for (tag of allTags(); track tag) {
              <option [value]="tag">{{ tag }}</option>
            }
          </select>
        </div>
        
        <div class="filter-group">
          <select [(ngModel)]="sortFilter" (change)="applyFilters()">
            <option value="recent">{{ 'admin.sort_recent' | translate }}</option>
            <option value="sales">{{ 'admin.sort_sales' | translate }}</option>
            <option value="rating">{{ 'admin.sort_rating' | translate }}</option>
            <option value="price_asc">{{ 'admin.sort_price_asc' | translate }}</option>
            <option value="price_desc">{{ 'admin.sort_price_desc' | translate }}</option>
          </select>
        </div>
      </div>

      <!-- Vue tableau -->
      @if (viewMode() === 'table') {
        <div class="packs-table">
          @if (loading()) {
            <app-skeleton-loader type="custom" height="400px" />
          } @else {
            <app-data-table
              [data]="filteredPacks()"
              [columns]="packColumns"
              [pageSize]="10"
              [showSearch]="false"
              [showPagination]="true"
              [sortable]="true"
              [trackByKey]="'id'"
              (sortChange)="onSortChange($event)"
            >
              <!-- Status badge template -->
              <ng-template #statusTemplate let-pack>
                <app-badge [variant]="pack.isActive ? 'success' : 'danger'" [rounded]="true">
                  {{ pack.isActive ? ('admin.active' | translate) : ('admin.inactive' | translate) }}
                </app-badge>
              </ng-template>
              
              <!-- Rating template -->
              <ng-template #ratingTemplate let-pack>
                <app-star-rating [value]="pack.ratingAverage || 0" [editable]="false" />
              </ng-template>
              
              <!-- Action buttons template -->
              <ng-template #actionButtonsTemplate let-pack>
                <button class="btn-icon" (click)="openEditModal(pack)" [attr.title]="'admin.edit' | translate">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button class="btn-icon btn-danger" (click)="openDeleteModal(pack)" [attr.title]="'admin.delete' | translate">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3,6 5,6 21,6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                </button>
              </ng-template>
            </app-data-table>
          }
        </div>
      }

      <!-- Vue grille -->
      @if (viewMode() === 'grid') {
        <div class="packs-grid">
          @if (loading()) {
            <app-skeleton-loader type="custom" height="400px" />
          } @else {
            @for (pack of filteredPacks(); track pack.id) {
              <div class="pack-card">
                <div class="pack-card-header">
                  <h3>{{ pack.nom }}</h3>
                  <div class="pack-tags">
                    @for (tag of getTags(pack.categorie ?? ''); track tag) {
                      <app-badge variant="primary" [rounded]="true">{{ tag }}</app-badge>
                    }
                  </div>
                </div>
                
                <div class="pack-card-body">
                  <p class="pack-description">{{ pack.description | slice:0:100 }}{{ pack.description.length > 100 ? '...' : '' }}</p>
                  <div class="pack-meta">
                    <span class="pack-price">{{ pack.prix | number:'1.2-2' }} {{ getCurrency() }}</span>
                    <app-star-rating [value]="pack.ratingAverage ?? 0" [maxStars]="5" />
                    <span class="pack-sales">{{ pack.salesCount }} {{ 'admin.sales' | translate }}</span>
                  </div>
                </div>
                
                <div class="pack-card-actions">
                  <button class="btn-icon" (click)="openEditModal(pack)" title="{{ 'admin.edit' | translate }}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <button class="btn-icon btn-danger" (click)="openDeleteModal(pack)" title="{{ 'admin.delete' | translate }}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3,6 5,6 21,6"/>
                      <path d="M19,6 17,6 15,6 13,6 11,6 9,6 7,6 5,6"/>
                      <line x1="10" y1="11" x2="10" y2="17"/>
                      <line x1="14" y1="11" x2="14" y2="17"/>
                      <path d="M9,6 10,6 10,4 12,4 12,6 13,6 13,4 15,4 15,6 16,6"/>
                      <polyline points="3,17 5,15 7,17 9,15 11,17 13,15 15,17 17,15 19,17 21,15"/>
                    </svg>
                  </button>
                </div>
              </div>
            }
          }
        </div>
      }

      <!-- Modal de création/modification -->
      @if (showPackModal()) {
        <app-modal 
          [title]="modalTitle()"
          [open]="showPackModal()"
          (close)="closePackModal()"
          [size]="'lg'"
        >
          <div class="pack-modal-content">
            <form (ngSubmit)="savePack()" class="pack-form">
              <div class="form-group">
                <label for="packName">{{ 'admin.name' | translate }} *</label>
                <input 
                  type="text" 
                  id="packName" 
                  [(ngModel)]="currentPack.nom" 
                  name="nom"
                  required
                  [placeholder]="'admin.pack_name_placeholder' | translate"
                />
              </div>
              
              <div class="form-group">
                <label for="packSlug">{{ 'admin.slug' | translate }} *</label>
                <input 
                  type="text" 
                  id="packSlug" 
                  [(ngModel)]="currentPack.slug" 
                  name="slug"
                  required
                  [placeholder]="'admin.slug_placeholder' | translate"
                  (blur)="generateSlug()"
                />
                <small class="hint">{{ 'admin.slug_hint' | translate }}</small>
              </div>
              
              <div class="form-group">
                <label for="packDescription">{{ 'admin.description' | translate }}</label>
                <textarea 
                  id="packDescription" 
                  [(ngModel)]="currentPack.description" 
                  name="description"
                  [placeholder]="'admin.description_placeholder' | translate"
                  rows="3"
                ></textarea>
              </div>
              
              <div class="form-group">
                <label for="packExtrait">{{ 'admin.excerpt' | translate }}</label>
                <textarea 
                  id="packExtrait" 
                  [(ngModel)]="currentPack.extrait" 
                  name="extrait"
                  [placeholder]="'admin.excerpt_placeholder' | translate"
                  rows="2"
                ></textarea>
              </div>
              
              <div class="form-group">
                <label for="packPrice">{{ 'admin.price' | translate }} *</label>
                <input 
                  type="number" 
                  id="packPrice" 
                  [(ngModel)]="currentPack.prix" 
                  name="prix"
                  required
                  min="0"
                  step="0.01"
                  [placeholder]="'admin.price_placeholder' | translate"
                />
                <span class="currency">{{ getCurrency() }}</span>
              </div>
              
              <div class="form-group">
                <label for="packCategory">{{ 'admin.category' | translate }}</label>
                <select id="packCategory" [(ngModel)]="currentPack.categorie" name="categorie">
                  <option value="">{{ 'admin.select_category' | translate }}</option>
                  @for (tag of allTags(); track tag) {
                    <option [value]="tag">{{ tag }}</option>
                  }
                </select>
              </div>
              
              <div class="form-group">
                <label for="packTags">{{ 'admin.tags' | translate }}</label>
                <input 
                  type="text" 
                  id="packTags" 
                  [(ngModel)]="currentPack.tags" 
                  name="tags"
                  [placeholder]="'admin.tags_placeholder' | translate"
                />
                <small class="hint">{{ 'admin.tags_hint' | translate }}</small>
              </div>
              
              <div class="form-group">
                <label for="packVersion">{{ 'admin.version' | translate }}</label>
                <input 
                  type="text" 
                  id="packVersion" 
                  [(ngModel)]="currentPack.version" 
                  name="version"
                  [placeholder]="'admin.version_placeholder' | translate"
                  value="1.0.0"
                />
              </div>
              
              <div class="form-group">
                <label for="packContent">{{ 'admin.content' | translate }}</label>
                <textarea 
                  id="packContent" 
                  [(ngModel)]="currentPack.contentPath" 
                  name="contentPath"
                  [placeholder]="'admin.content_placeholder' | translate"
                  rows="3"
                ></textarea>
              </div>
              
              <div class="form-actions">
                <button type="submit" class="btn btn-primary" [disabled]="!isFormValid()">
                  <span>{{ isEditMode() ? ('admin.update' | translate) : ('admin.create' | translate) }}</span>
                </button>
                <button type="button" class="btn btn-secondary" (click)="closePackModal()">
                  {{ 'admin.cancel' | translate }}
                </button>
              </div>
            </form>
          </div>
        </app-modal>
      }

      <!-- Modal de confirmation de suppression -->
      @if (showDeleteConfirm()) {
        <app-confirm-dialog
          [title]="'admin.delete_pack' | translate"
          [message]="deleteWarning()"
          [confirmText]="'admin.delete' | translate"
          [cancelText]="'admin.cancel' | translate"
          [type]="'danger'"
          [open]="showDeleteConfirm()"
          (confirmed)="confirmDelete()"
          (cancelled)="cancelDelete()"
        />
      }

      <!-- Toast container -->
      <div class="toast-container"></div>
    </div>
  `,
  styles: [`
    .pack-list {
      padding: var(--space-lg);
      max-width: 1400px;
      margin: 0 auto;
    }
    
    .pack-list-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: var(--space-xl);
      gap: var(--space-lg);
    }
    
    .header-content h1 {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0 0 var(--space-xs);
    }
    
    .header-subtitle {
      color: var(--text-secondary);
      margin: 0;
    }
    
    .header-actions {
      display: flex;
      gap: var(--space-sm);
      align-items: center;
    }
    
    .view-toggle {
      padding: var(--space-sm) var(--space-md);
    }
    
    .view-toggle svg {
      width: 18px;
      height: 18px;
    }
    
    .filters-panel {
      display: flex;
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
    }
    
    .filter-group {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      padding: var(--space-xs) var(--space-md);
    }
    
    .search-group {
      flex: 2;
    }
    
    .search-group svg {
      width: 18px;
      height: 18px;
      color: var(--text-secondary);
    }
    
    .search-group input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs);
    }
    
    .search-group input:focus {
      outline: none;
    }
    
    .search-group input::placeholder {
      color: var(--text-tertiary);
    }
    
    .filter-group select,
    .filter-group input[type="text"],
    .filter-group input[type="number"] {
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs);
    }
    
    .filter-group select:focus,
    .filter-group input:focus {
      outline: none;
    }
    
    .packs-table {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      overflow: hidden;
    }
    
    .packs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: var(--space-lg);
    }
    
    .pack-card {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      padding: var(--space-lg);
      transition: transform var(--transition), box-shadow var(--transition);
    }
    
    .pack-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--shadow-lg);
    }
    
    .pack-card-header h3 {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-sm);
    }
    
    .pack-tags {
      display: flex;
      gap: var(--space-xs);
      flex-wrap: wrap;
      margin-bottom: var(--space-sm);
    }
    
    .pack-card-body {
      margin-bottom: var(--space-md);
    }
    
    .pack-description {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      line-height: 1.5;
      margin: 0 0 var(--space-md);
    }
    
    .pack-meta {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      flex-wrap: wrap;
    }
    
    .pack-price {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--accent-500);
    }
    
    .pack-sales {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }
    
    .pack-card-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-sm);
      padding-top: var(--space-md);
      border-top: 1px solid var(--border-light);
    }
    
    .btn-icon {
      width: 36px;
      height: 36px;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .btn-icon svg {
      width: 18px;
      height: 18px;
    }
    
    .btn-danger svg {
      stroke: var(--danger-500);
    }
    
    /* Modal styles */
    .pack-modal-content {
      padding: 0;
    }
    
    .pack-form {
      display: flex;
      flex-direction: column;
      gap: var(--space-lg);
      padding: var(--space-lg);
    }
    
    .form-group {
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }
    
    .form-group label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
    }
    
    .form-group input,
    .form-group textarea,
    .form-group select {
      padding: var(--space-sm) var(--space-md);
      border: 1px solid var(--border-light);
      background: var(--surface);
      color: var(--text-primary);
      border-radius: var(--radius);
      font-size: var(--font-size-md);
    }
    
    .form-group input:focus,
    .form-group textarea:focus,
    .form-group select:focus {
      outline: none;
      border-color: var(--accent-500);
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
    }
    
    .form-group textarea {
      resize: vertical;
      min-height: 80px;
      font-family: inherit;
    }
    
    .form-group .hint {
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
    }
    
    .currency {
      position: absolute;
      right: var(--space-md);
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-secondary);
      pointer-events: none;
    }
    
    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-md);
      padding-top: var(--space-md);
      border-top: 1px solid var(--border-light);
    }
    
    .form-actions .btn {
      min-width: 120px;
    }
    
    /* Responsive */
    @media (max-width: 1024px) {
      .filters-panel {
        flex-direction: column;
        align-items: stretch;
      }
      
      .search-group {
        flex: none;
      }
    }
    
    @media (max-width: 768px) {
      .pack-list-header {
        flex-direction: column;
        align-items: stretch;
      }
      
      .header-actions {
        justify-content: flex-start;
      }
      
      .packs-grid {
        grid-template-columns: 1fr;
      }
    }
  `],
  providers: [ToastService]
})
export class PackListComponent implements OnInit, AfterViewInit {
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  
  @ViewChild('statusTemplate', { static: false }) statusTemplate!: TemplateRef<any>;
  @ViewChild('ratingTemplate', { static: false }) ratingTemplate!: TemplateRef<any>;
  @ViewChild('actionButtonsTemplate', { static: false }) actionButtonsTemplate!: TemplateRef<any>;
  
  // Données
  packs = signal<PackAdminView[]>([]);
  loading = signal(true);
  allTags = signal<string[]>([]);
  
  // Filtres
  searchQuery = '';
  tagFilter = '';
  sortFilter = 'recent';
  
  // Mode d'affichage
  viewMode = signal<'table' | 'grid'>('table');
  
  packColumns: DataTableColumn<PackAdminView>[] = [];
  
  // Modal
  showPackModal = signal(false);
  showDeleteConfirm = signal(false);
  modalTitle = signal('');
  isEditMode = signal(false);
  
  // Pack en cours d'édition
  currentPack: PackAdminView = {
    id: 0,
    slug: '',
    nom: '',
    description: '',
    prix: 0,
    isActive: true
  };
  
  // Pack à supprimer
  packToDelete: PackAdminView | null = null;
  
  // Filtres appliqués
  filteredPacks = signal<PackAdminView[]>([]);

  async ngOnInit(): Promise<void> {
    await this.loadPacks();
    await this.loadTags();
  }
  
  ngAfterViewInit(): void {
    this.packColumns = [
      {
        key: 'nom',
        header: 'admin.packs.name',
        sortable: true
      },
      {
        key: 'prix',
        header: 'admin.packs.price',
        sortable: true,
        width: '120px',
        align: 'right',
        cell: (pack) => `${pack.prix.toFixed(2)} ${this.getCurrency()}`
      },
      {
        key: 'ratingAverage',
        header: 'admin.rating',
        sortable: true,
        width: '150px',
        align: 'center',
        cellTemplate: this.ratingTemplate
      },
      {
        key: 'salesCount',
        header: 'admin.sales',
        sortable: true,
        width: '100px',
        align: 'center',
        cell: (pack) => String(pack.salesCount || 0)
      },
      {
        key: 'isActive',
        header: 'admin.status',
        sortable: true,
        width: '120px',
        align: 'center',
        cellTemplate: this.statusTemplate
      },
      {
        key: 'createdAt',
        header: 'admin.created_at',
        sortable: true,
        width: '180px',
        cell: (pack) => this.formatDate(pack.createdAt || '')
      },
      {
        key: 'actions',
        header: 'admin.actions',
        sortable: false,
        width: '150px',
        align: 'center',
        cellTemplate: this.actionButtonsTemplate
      }
    ];
  }

  async loadPacks(): Promise<void> {
    this.loading.set(true);
    try {
      const packs = await this.adminService.getAllPacksAdmin().toPromise();
      this.packs.set(packs || []);
      this.filteredPacks.set(packs || []);
    } catch (error) {
      console.error('Error loading packs:', error);
    } finally {
      this.loading.set(false);
    }
  }

  async loadTags(): Promise<void> {
    // Pour l'instant, on récupère les catégories depuis les packs
    const packs = this.packs();
    const tags = Array.from(new Set(packs.map(p => p.categorie).filter((c): c is string => c != null && c.trim() !== '')));
    this.allTags.set(tags);
  }

  applyFilters(): void {
    const packs = this.packs();
    let filtered = [...packs];
    
    // Filtre par recherche
    if (this.searchQuery && this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(pack => 
        pack.nom.toLowerCase().includes(query) ||
        pack.description.toLowerCase().includes(query) ||
        (pack.categorie?.toLowerCase()?.includes(query) ?? false) ||
        (pack.tags && pack.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }
    
    // Filtre par tag
    if (this.tagFilter && this.tagFilter.trim()) {
      filtered = filtered.filter(pack => pack.categorie === this.tagFilter);
    }
    
    // Tri
    filtered.sort((a, b) => {
      switch (this.sortFilter) {
        case 'sales':
          return (b.salesCount ?? 0) - (a.salesCount ?? 0);
        case 'rating':
          return (b.ratingAverage ?? 0) - (a.ratingAverage ?? 0);
        case 'price_asc':
          return (a.prix ?? 0) - (b.prix ?? 0);
        case 'price_desc':
          return (b.prix ?? 0) - (a.prix ?? 0);
        case 'recent':
        default:
          return new Date(b.createdAt ?? '').getTime() - new Date(a.createdAt ?? '').getTime();
      }
    });
    
    this.filteredPacks.set(filtered);
  }

  onSortChange(sort: SortDirection): void {
    this.sortFilter = sort.key + (sort.direction === 'desc' ? '_desc' : '');
    this.applyFilters();
  }

  toggleView(mode: 'table' | 'grid'): void {
    this.viewMode.set(mode);
  }

  // Modal methods
  openCreateModal(): void {
    this.isEditMode.set(false);
    this.modalTitle.set('Créer un pack');
    this.currentPack = {
      id: 0,
      slug: '',
      nom: '',
      description: '',
      prix: 0,
      image: '',
      categorie: '',
      isActive: true,
      createdAt: '',
      updatedAt: '',
      salesCount: 0,
      ratingAverage: 0,
      reviewCount: 0
    };
    this.showPackModal.set(true);
  }

  openEditModal(pack: PackAdminView): void {
    this.isEditMode.set(true);
    this.modalTitle.set('Modifier le pack');
    this.currentPack = { ...pack };
    this.showPackModal.set(true);
  }

  closePackModal(): void {
    this.showPackModal.set(false);
  }

  savePack(): void {
    if (!this.isFormValid()) return;
    
    const packData = {
      nom: this.currentPack.nom || '',
      slug: this.currentPack.slug || '',
      description: this.currentPack.description || '',
      prix: this.currentPack.prix || 0,
      image: this.currentPack.image || '',
      categorie: this.currentPack.categorie || '',
      extrait: this.currentPack.extrait || '',
      contentPath: this.currentPack.contentPath || '',
      version: this.currentPack.version || '1.0.0'
    };
    
    if (this.isEditMode()) {
      this.adminService.updatePack(this.currentPack.id, packData).subscribe({
        next: () => {
          this.toastService.showSuccess('Pack mis à jour');
          this.closePackModal();
          this.loadPacks();
        },
        error: (err) => {
          this.toastService.showError('Erreur lors de la mise à jour');
          console.error('Error updating pack:', err);
        }
      });
    } else {
      this.adminService.createPack(packData).subscribe({
        next: () => {
          this.toastService.showSuccess('Pack créé');
          this.closePackModal();
          this.loadPacks();
        },
        error: (err) => {
          this.toastService.showError('Erreur lors de la création');
          console.error('Error creating pack:', err);
        }
      });
    }
  }

  // Delete methods
  openDeleteModal(pack: PackAdminView): void {
    this.packToDelete = pack;
    this.loadDeleteImpact(pack.id);
  }

  async loadDeleteImpact(packId: number): Promise<void> {
    try {
      const impact = await this.adminService.getDeleteImpact(packId).toPromise();
      // Pour l'instant, on affiche juste le warning générique
      this.showDeleteConfirm.set(true);
    } catch (error) {
      this.toastService.showError('admin.error_loading_impact');
    }
  }

  deleteWarning(): string {
    if (!this.packToDelete) return '';
    return `Le pack "${this.packToDelete.nom}" sera supprimé. Cette action est irréversible.`;
  }

  confirmDelete(): void {
    if (!this.packToDelete) return;
    
    this.adminService.deletePack(this.packToDelete.id).subscribe({
      next: () => {
        this.toastService.showSuccess('admin.pack_deleted');
        this.cancelDelete();
        this.loadPacks();
      },
      error: (err) => {
        this.toastService.showError('admin.error_deleting_pack');
        console.error('Error deleting pack:', err);
      }
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.packToDelete = null;
  }

  // Utilitaires
  isFormValid(): boolean {
    return !!(this.currentPack.nom?.trim()) &&
           !!(this.currentPack.slug?.trim()) &&
           (this.currentPack.prix ?? 0) > 0;
  }

  generateSlug(): void {
    if (this.currentPack.nom) {
      this.currentPack.slug = this.currentPack.nom
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
    }
  }

  getTags(categorie: string): string[] {
    if (!categorie) return [];
    return categorie.split(',').map(t => t.trim()).filter(t => t);
  }



  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('fr-FR', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  }

  getCurrency(): string {
    return 'TND';
  }
}
