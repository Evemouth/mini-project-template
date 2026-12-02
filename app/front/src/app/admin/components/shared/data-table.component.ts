import { Component, input, output, signal, computed, SimpleChanges, OnChanges, OnInit, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { SkeletonLoaderComponent } from './skeleton-loader.component';
import { EmptyStateComponent } from './empty-state.component';

/**
 * Composant DataTable générique
 * 
 * Tableau avec :
 * - Tri par colonne (clic sur l'en-tête)
 * - Pagination
 * - Recherche/filtrage
 * - Sélection multiple (optionnelle)
 * - Chargement (skeleton)
 * - Vide (empty state)
 * 
 * Options :
 * - data: tableau des données
 * - columns: configuration des colonnes
 * - pageSize: nombre d'éléments par page
 * - showPagination: afficher la pagination
 * - showSearch: afficher la barre de recherche
 * - sortable: permettre le tri
 * - selectable: permettre la sélection multiple
 * - loading: état de chargement
 * 
 * Types :
 * interface DataTableColumn<T> {
 *   key: string;
 *   header: string; // clé de traduction ou texte
 *   sortable?: boolean;
 *   width?: string;
 *   cell?: (item: T) => string | HTMLElement; // template custom
 * }
 */

export interface DataTableColumn<T = unknown> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  cell?: (item: T) => string;
  cellTemplate?: TemplateRef<any>;
}

export interface SortDirection {
  key: string;
  direction: 'asc' | 'desc' | null;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, TranslateModule, FormsModule, SkeletonLoaderComponent, EmptyStateComponent],
  template: `
    <div class="data-table">
      <!-- Recherche -->
      @if (showSearch()) {
        <div class="data-table-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="M21 21l-4.35-4.35"/>
          </svg>
          <input 
            type="text"
            [placeholder]="searchPlaceholder() | translate"
            [(ngModel)]="searchQuery"
            (ngModelChange)="onSearch()"
          />
        </div>
      }
      
      <!-- Table -->
      <div class="data-table-container">
        <table class="data-table-table">
          <!-- En-tête -->
          <thead>
            <tr>
              @if (selectable()) {
                <th class="data-table-header data-table-checkbox" [style.width]="'40px'">
                  <input 
                    type="checkbox"
                    [checked]="allSelected()"
                    [indeterminate]="someSelected()"
                    (change)="toggleAll()"
                  />
                </th>
              }
              @for (col of columns(); track col.key) {
                <th 
                  class="data-table-header"
                  [class.sortable]="col.sortable"
                  [class.sort-asc]="sortKey() === col.key && sortDirection() === 'asc'"
                  [class.sort-desc]="sortKey() === col.key && sortDirection() === 'desc'"
                  [style.width]="col.width"
                  [style.text-align]="col.align || 'left'"
                  (click)="sortable() ? sort(col.key) : null"
                >
                  <span>{{ col.header | translate }}</span>
                  @if (col.sortable) {
                    <span class="sort-indicator">
                      @if (sortKey() === col.key) {
                        @if (sortDirection() === 'asc') {
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="18,15 12,9 6,15"/>
                          </svg>
                        } @else {
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="6,9 12,15 18,9"/>
                          </svg>
                        }
                      } @else {
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="6,9 12,15 18,9"/>
                          <polyline points="6,15 12,9 18,15"/>
                        </svg>
                      }
                    </span>
                  }
                </th>
              }
            </tr>
          </thead>
          
          <!-- Corps -->
          <tbody>
            @if (loading()) {
              <tr>
                <td [attr.colspan]="columns().length + (selectable() ? 1 : 0)">
                  <app-skeleton-loader type="table" [count]="1" />
                </td>
              </tr>
            } @else if (filteredData().length === 0) {
              <tr>
                <td [attr.colspan]="columns().length + (selectable() ? 1 : 0)">
                  <app-empty-state 
                    [illustration]="'search'"
                    [title]="'data_table.no_results'"
                    [message]="'data_table.no_results_description'"
                  />
                </td>
              </tr>
            } @else {
              @for (item of paginatedData(); track trackByFn(item)) {
                <tr 
                  class="data-table-row"
                  [class.selected]="isSelected(item)"
                  (click)="onRowClick(item)"
                >
                  @if (selectable()) {
                    <td class="data-table-cell data-table-checkbox">
                      <input 
                        type="checkbox"
                        [checked]="isSelected(item)"
                        (click)="$event.stopPropagation()"
                        (change)="toggleSelect(item)"
                      />
                    </td>
                  }
                  @for (col of columns(); track col.key) {
                    <td 
                      class="data-table-cell"
                      [style.text-align]="col.align || 'left'"
                    >
                      @if (col.cellTemplate) {
                        <ng-container *ngTemplateOutlet="col.cellTemplate; context: {$implicit: item}"></ng-container>
                      } @else if (col.cell) {
                        {{ col.cell(item) }}
                      } @else {
                        {{ getValue(item, col.key) }}
                      }
                    </td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
      
      <!-- Pagination -->
      @if (showPagination() && !loading()) {
        <div class="data-table-pagination">
          <div class="pagination-info">
            @if (filteredData().length === 0) {
              {{ 'data_table.no_results' | translate }}
            } @else {
              {{ 'data_table.showing_of' | translate:{ from: pageFrom(), to: pageTo(), total: filteredData().length } }}
            }
          </div>
          <div class="pagination-controls">
            <label class="page-size-select">
              <span>{{ 'data_table.per_page' | translate }}</span>
              <select [ngModel]="currentPageSize()" (ngModelChange)="changePageSize($event)">
                <option [ngValue]="10">10</option>
                <option [ngValue]="25">25</option>
                <option [ngValue]="50">50</option>
              </select>
            </label>
            @if (totalPages() > 1) {
              <button
                type="button"
                class="btn btn-icon pagination-arrow"
                (click)="prevPage()"
                [disabled]="currentPage() === 1"
                [attr.aria-disabled]="currentPage() === 1"
                [attr.aria-label]="'data_table.previous_page' | translate"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="15,18 9,12 15,6"/>
                </svg>
              </button>
              @for (p of pageNumbers(); track $index) {
                @if (p === '…') {
                  <span class="pagination-ellipsis">…</span>
                } @else {
                  <button
                    type="button"
                    class="pagination-page-btn"
                    [class.active]="p === currentPage()"
                    [attr.aria-current]="p === currentPage() ? 'page' : null"
                    (click)="goToPage(p)"
                  >{{ p }}</button>
                }
              }
              <button
                type="button"
                class="btn btn-icon pagination-arrow"
                (click)="nextPage()"
                [disabled]="currentPage() >= totalPages()"
                [attr.aria-disabled]="currentPage() >= totalPages()"
                [attr.aria-label]="'data_table.next_page' | translate"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="9,18 15,12 9,6"/>
                </svg>
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .data-table {
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
    }
    
    .data-table-search {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      padding: var(--space-sm) var(--space-md);
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      max-width: 400px;
      align-self: flex-end;
    }
    
    .data-table-search svg {
      width: 18px;
      height: 18px;
      stroke: var(--text-tertiary);
      flex-shrink: 0;
    }
    
    .data-table-search input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
    }
    
    .data-table-search input:focus {
      outline: none;
    }
    
    .data-table-search input::placeholder {
      color: var(--text-tertiary);
    }
    
    .data-table-container {
      overflow-x: auto;
      border-radius: var(--radius);
      border: 1px solid var(--border-light);
      background: var(--surface);
    }
    
    .data-table-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-size-sm);
    }
    
    .data-table-header {
      text-align: left;
      padding: var(--space-md) var(--space-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-secondary);
      background: var(--bg-tertiary);
      border-bottom: 1px solid var(--border-light);
      position: relative;
      cursor: pointer;
      user-select: none;
    }
    
    .data-table-header:not(.sortable):hover {
      background: transparent;
      cursor: default;
    }
    
    .data-table-header.sortable:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .data-table-header.sort-asc,
    .data-table-header.sort-desc {
      background: var(--bg-tertiary);
    }
    
    .sort-indicator {
      display: inline-flex;
      align-items: center;
      margin-left: 4px;
      width: 12px;
      height: 12px;
      opacity: 0.5;
      transition: opacity var(--transition);
    }

    .data-table-header.sortable .sort-indicator {
      opacity: 1;
    }

    /* Colonne de tri active : libellé + flèche en couleur accent */
    .data-table-header.sort-asc,
    .data-table-header.sort-desc {
      color: var(--accent-500);
    }

    .data-table-header.sort-asc .sort-indicator,
    .data-table-header.sort-desc .sort-indicator {
      opacity: 1;
    }

    .sort-indicator svg {
      width: 12px;
      height: 12px;
      stroke: currentColor;
    }
    
    .data-table-row {
      transition: background-color var(--transition);
    }
    
    .data-table-row:hover:not(.selected) {
      background: var(--surface-hover);
    }
    
    .data-table-row.selected {
      background: rgba(99, 102, 241, 0.1);
    }
    
    .data-table-cell {
      padding: var(--space-md) var(--space-lg);
      border-bottom: 1px solid var(--border-light);
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .data-table-checkbox {
      text-align: center !important;
      width: 40px !important;
    }
    
    .data-table-checkbox input[type="checkbox"] {
      accent-color: var(--accent-500);
    }
    
    .data-table-pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-md);
      padding: var(--space-md) var(--space-lg);
      border-top: 1px solid var(--border-light);
    }

    .pagination-info {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }

    .pagination-controls {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
      flex-wrap: wrap;
    }

    .page-size-select {
      display: inline-flex;
      flex-direction: row;
      flex-wrap: nowrap;
      align-items: center;
      white-space: nowrap;
      gap: var(--space-xs);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }

    .page-size-select select {
      padding: var(--space-xs) var(--space-sm);
      border: 1px solid var(--border-light);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text-primary);
      font-size: var(--font-size-sm);
    }

    .pagination-controls .btn-icon {
      width: 36px;
      height: 36px;
      padding: 0;
    }

    .pagination-controls .btn-icon svg {
      width: 18px;
      height: 18px;
    }

    .pagination-arrow:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .pagination-page-btn {
      min-width: 32px;
      height: 32px;
      padding: 0 var(--space-xs);
      border: none;
      border-radius: var(--radius);
      background: transparent;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
      cursor: pointer;
      transition: background var(--transition), color var(--transition);
    }

    .pagination-page-btn:hover:not(.active) {
      background: var(--surface-hover);
      color: var(--text-primary);
    }

    .pagination-page-btn.active {
      background: linear-gradient(135deg, var(--accent-500, #6366f1), var(--accent-cyan, #06b6d4));
      color: #fff;
      font-weight: var(--font-weight-semibold);
    }

    .pagination-ellipsis {
      color: var(--text-tertiary);
      padding: 0 var(--space-xs);
    }

    /* Responsive */
    @media (max-width: 768px) {
      .data-table-search {
        max-width: 100%;
      }
    }

    @media (max-width: 600px) {
      .data-table-pagination {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class DataTableComponent<T = unknown> implements OnChanges, OnInit {
  private static readonly PAGE_SIZE_KEY = 'data_table.pageSize';
  private static readonly PAGE_SIZES = [10, 25, 50];

  data = input<T[]>([]);
  columns = input<DataTableColumn<T>[]>([]);
  pageSize = input<number>(10);
  showPagination = input<boolean>(true);
  showSearch = input<boolean>(true);
  sortable = input<boolean>(true);
  selectable = input<boolean>(false);
  loading = input<boolean>(false);
  searchPlaceholder = input<string>('data_table.search_placeholder');
  trackByKey = input<string>('id');
  
  sortChange = output<SortDirection>();
  pageChange = output<number>();
  searchChange = output<string>();
  selectionChange = output<T[]>();
  rowClick = output<T>();
  
  searchQuery = '';
  sortKey = signal<string>('');
  sortDirection = signal<'asc' | 'desc' | null>(null);
  currentPage = signal<number>(1);
  /** Taille de page effective : préférence localStorage, sinon input pageSize (défaut 10) */
  currentPageSize = signal<number>(10);
  selectedItems = signal<T[]>([]);

  filteredData = signal<T[]>([]);
  paginatedData = signal<T[]>([]);

  constructor() {
    this.updateFilteredData();
    this.updatePaginatedData();
  }

  ngOnInit(): void {
    this.currentPageSize.set(this.readStoredPageSize() ?? this.pageSize());
    this.updatePaginatedData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data']) {
      this.updateFilteredData();
      // Après une suppression qui vide la dernière page, recule d'une page
      const total = this.totalPages();
      if (this.currentPage() > total) {
        this.currentPage.set(Math.max(1, total));
      }
      this.updatePaginatedData();
    }
    if (changes['searchQuery'] || changes['sortKey'] || changes['sortDirection']) {
      // Filtre / recherche / tri : retour à la page 1
      this.currentPage.set(1);
      this.updateFilteredData();
      this.updatePaginatedData();
    }
    if (changes['pageSize']) {
      if (this.readStoredPageSize() == null) {
        this.currentPageSize.set(this.pageSize());
      }
      this.currentPage.set(1);
      this.updatePaginatedData();
    }
  }
  
  private updateFilteredData(): void {
    let result = [...this.data()];
    
    // Filtrer par recherche
    if (this.searchQuery && this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      result = result.filter(item => 
        this.columns().some(col => {
          const value = this.getValue(item, col.key);
          return value?.toString().toLowerCase().includes(query);
        })
      );
    }
    
    // Trier
    if (this.sortKey() && this.sortDirection()) {
      result.sort((a, b) => {
        const aVal = this.getValue(a, this.sortKey()!);
        const bVal = this.getValue(b, this.sortKey()!);
        
        if (aVal === bVal) return 0;
        if (aVal == null) return this.sortDirection() === 'asc' ? -1 : 1;
        if (bVal == null) return this.sortDirection() === 'asc' ? 1 : -1;
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return this.sortDirection() === 'asc' ? aVal - bVal : bVal - aVal;
        }
        
        const aStr = String(aVal).toLowerCase();
        const bStr = String(bVal).toLowerCase();
        return this.sortDirection() === 'asc' 
          ? aStr.localeCompare(bStr) 
          : bStr.localeCompare(aStr);
      });
    }
    
    this.filteredData.set(result);
  }

  private updatePaginatedData(): void {
    const start = (this.currentPage() - 1) * this.currentPageSize();
    const end = start + this.currentPageSize();
    this.paginatedData.set(this.filteredData().slice(start, end));
  }

  sort(key: string): void {
    if (!this.sortable()) return;

    let direction: 'asc' | 'desc' | null = null;

    if (this.sortKey() === key) {
      if (this.sortDirection() === null) {
        direction = 'asc';
      } else if (this.sortDirection() === 'asc') {
        direction = 'desc';
      } else {
        direction = null;
      }
    } else {
      direction = 'asc';
    }

    this.sortKey.set(key);
    this.sortDirection.set(direction);
    this.currentPage.set(1); // tri = retour page 1
    this.sortChange.emit({ key, direction });
    this.updateFilteredData();
    this.updatePaginatedData();
  }

  onSearch(): void {
    this.searchChange.emit(this.searchQuery);
    this.currentPage.set(1); // recherche = retour page 1
    this.updateFilteredData();
    this.updatePaginatedData();
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(v => v - 1);
      this.pageChange.emit(this.currentPage());
      this.updatePaginatedData();
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(v => v + 1);
      this.pageChange.emit(this.currentPage());
      this.updatePaginatedData();
    }
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.currentPage()) {
      this.currentPage.set(page);
      this.pageChange.emit(page);
      this.updatePaginatedData();
    }
  }

  changePageSize(size: number): void {
    if (!DataTableComponent.PAGE_SIZES.includes(size)) return;
    this.currentPageSize.set(size);
    try {
      localStorage.setItem(DataTableComponent.PAGE_SIZE_KEY, String(size));
    } catch { /* stockage indisponible */ }
    this.currentPage.set(1);
    this.updatePaginatedData();
  }

  private readStoredPageSize(): number | null {
    try {
      const v = Number(localStorage.getItem(DataTableComponent.PAGE_SIZE_KEY));
      return DataTableComponent.PAGE_SIZES.includes(v) ? v : null;
    } catch {
      return null;
    }
  }

  pageFrom(): number {
    return this.filteredData().length === 0 ? 0 : (this.currentPage() - 1) * this.currentPageSize() + 1;
  }

  pageTo(): number {
    return Math.min(this.currentPage() * this.currentPageSize(), this.filteredData().length);
  }

  /** Numéros de pages affichés : 1..7 en entier, sinon fenêtre autour de la page active avec ellipses */
  pageNumbers = computed<(number | '…')[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages: (number | '…')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('…');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('…');
    pages.push(total);
    return pages;
  });
  
  onRowClick(item: T): void {
    if (this.selectable()) {
      this.toggleSelect(item);
    } else {
      this.rowClick.emit(item);
    }
  }

  toggleSelect(item: T): void {
    if (!this.selectable()) return;
    
    this.selectedItems.update(items => {
      const index = items.findIndex(i => this.trackByFn(i) === this.trackByFn(item));
      if (index >= 0) {
        return items.filter((_, i) => i !== index);
      } else {
        return [...items, item];
      }
    });
    this.selectionChange.emit(this.selectedItems());
  }
  
  toggleAll(): void {
    if (!this.selectable()) return;
    
    if (this.allSelected()) {
      this.selectedItems.set([]);
    } else {
      this.selectedItems.set([...this.paginatedData()]);
    }
    this.selectionChange.emit(this.selectedItems());
  }
  
  allSelected = () => this.selectedItems().length > 0 && 
    this.paginatedData().length > 0 && 
    this.paginatedData().every(item => 
      this.selectedItems().some(sel => this.trackByFn(sel) === this.trackByFn(item))
    );
  
  someSelected = () => this.selectedItems().length > 0 && !this.allSelected();
  
  isSelected = (item: T) => 
    this.selectedItems().some(sel => this.trackByFn(sel) === this.trackByFn(item));
  
  totalPages = () => Math.max(1, Math.ceil(this.filteredData().length / this.currentPageSize()));
  
  trackByFn = (item: T) => this.getValue(item, this.trackByKey());
  
  getValue(item: T, key: string): unknown {
    if (item == null) return null;
    if (typeof item === 'object' && key in item) {
      return (item as Record<string, unknown>)[key];
    }
    return '';
  }
}
