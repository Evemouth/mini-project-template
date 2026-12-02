import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { AdminService, PackAdminView, PackDeleteImpact } from '../../admin.service';
import { StatsService } from '../../services/stats.service';
import { ModalComponent } from '../shared/modal.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { ToastService } from '../shared/toast.service';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';

interface PackColumn {
  key: string;
  header: string;
  sortable: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

@Component({
  selector: 'app-pack-list',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    FormsModule,
    ModalComponent,
    ConfirmDialogComponent,
    StarRatingComponent,
    SkeletonLoaderComponent,
    FormatDatePipe
  ],
  template: `
    <div class="pack-list">
      <!-- En-tête -->
      <div class="pack-list-header">
        <div class="header-content">
          <h1>{{ 'admin.packs_title' | translate }}</h1>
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

          <!-- Toggle vue tableau/grille -->
          <button
            class="btn btn-secondary view-toggle"
            [class.active]="viewMode() === 'table'"
            (click)="toggleView('table')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <line x1="3" y1="9" x2="21" y2="9"/>
              <line x1="9" y1="21" x2="9" y2="9"/>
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
            (ngModelChange)="onFilterChange()"
          />
        </div>

        <div class="filter-group">
          <select [(ngModel)]="tagFilter" (change)="onFilterChange()">
            <option value="">{{ 'admin.all_categories' | translate }}</option>
            @for (tag of allTags(); track tag) {
              <option [value]="tag">{{ tag }}</option>
            }
          </select>
        </div>

        <div class="filter-group">
          <select [(ngModel)]="sortPreset" (change)="onSortPresetChange()">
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
          } @else if (filteredPacks().length === 0) {
            <div class="empty-state">
              <strong>{{ 'data_table.no_results' | translate }}</strong>
              <p>{{ 'data_table.no_results_description' | translate }}</p>
            </div>
          } @else {
            <div class="table-scroll">
              <table class="packs-table-el">
                <thead>
                  <tr>
                    @for (col of columns; track col.key) {
                      <th
                        [class.sortable]="col.sortable"
                        [class.sort-asc]="col.sortable && sortKey() === col.key && sortDir() === 'asc'"
                        [class.sort-desc]="col.sortable && sortKey() === col.key && sortDir() === 'desc'"
                        [style.width]="col.width"
                        [style.text-align]="col.align || 'left'"
                        (click)="col.sortable ? toggleSort(col.key) : null"
                      >
                        <span>{{ col.header | translate }}</span>
                        @if (col.sortable) {
                          <span class="sort-indicator">
                            @if (sortKey() === col.key && sortDir() === 'asc') {
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="18,15 12,9 6,15"/>
                              </svg>
                            } @else {
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="6,9 12,15 18,9"/>
                              </svg>
                            }
                          </span>
                        }
                      </th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (pack of paginatedPacks(); track pack.id; let i = $index) {
                    <tr
                      class="pack-row"
                      [class.removing]="removingId() === pack.id"
                      [style.animation-delay.ms]="i * 50"
                    >
                      <!-- Pack : nom + slug + tags -->
                      <td>
                        <div class="pack-cell">
                          <span class="pack-name">{{ pack.name }}</span>
                          <span class="pack-slug">{{ pack.slug }}</span>
                          @if (pack.tags?.length) {
                            <div class="pack-tags">
                              @for (tag of pack.tags; track tag) {
                                <span
                                  class="tag-pill"
                                  [style.background]="tagColor(tag, true)"
                                  [style.color]="tagColor(tag, false)"
                                >{{ tag }}</span>
                              }
                            </div>
                          }
                        </div>
                      </td>
                      <!-- Prix -->
                      <td class="price-cell">{{ formatPrice(pack.prix) }}</td>
                      <!-- Note : étoiles 16px + valeur arrondie + nb d'avis -->
                      <td>
                        <div class="rating-cell">
                          <app-star-rating
                            [value]="pack.averageRating || 0"
                            [editable]="false"
                            [size]="16"
                            [color]="'warning'"
                          />
                          <span class="rating-value">{{ (pack.averageRating || 0) | number:'1.1-1' }}</span>
                          <span class="rating-count">({{ pack.reviewCount || 0 }})</span>
                        </div>
                      </td>
                      <!-- Achats -->
                      <td class="achats-cell" [title]="countLabel('purchase', purchases()[pack.id] ?? 0)">{{ purchases()[pack.id] ?? 0 }}</td>
                      <!-- Créé le -->
                      <td>
                        <span class="date-cell" [title]="pack.createdAt | formatDate:'full'">
                          <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"/>
                            <polyline points="12 6 12 12 16 14"/>
                          </svg>
                          {{ pack.createdAt | formatDate }}
                        </span>
                      </td>
                      <!-- Actions -->
                      <td class="actions-cell">
                        <button class="btn-icon" (click)="openEditModal(pack)" [attr.title]="'admin.edit' | translate">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button class="btn-icon btn-danger" (click)="openDeleteModal(pack)" [attr.title]="'admin.delete' | translate" [attr.aria-label]="'admin.delete' | translate">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3,6 5,6 21,6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            <line x1="10" y1="11" x2="10" y2="17"/>
                            <line x1="14" y1="11" x2="14" y2="17"/>
                          </svg>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
          @if (!loading()) {
            <div class="pack-pagination">
              <span class="pagination-info">
                @if (filteredPacks().length === 0) {
                  {{ 'data_table.no_results' | translate }}
                } @else {
                  {{ 'data_table.showing_of' | translate:{ from: pageFrom(), to: pageTo(), total: filteredPacks().length } }}
                }
              </span>
              <div class="pagination-controls">
                <label class="page-size-select">
                  <span>{{ 'data_table.per_page' | translate }}</span>
                  <select [ngModel]="pageSize()" (ngModelChange)="changePageSize($event)">
                    <option [ngValue]="10">10</option>
                    <option [ngValue]="25">25</option>
                    <option [ngValue]="50">50</option>
                  </select>
                </label>
                @if (totalPages() > 1) {
                  <button type="button" class="btn btn-icon pagination-arrow" (click)="prevPage()"
                    [disabled]="currentPage() === 1" [attr.aria-disabled]="currentPage() === 1"
                    [attr.aria-label]="'data_table.previous_page' | translate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="15,18 9,12 15,6"/>
                    </svg>
                  </button>
                  @for (p of pageNumbers(); track $index) {
                    @if (p === '…') {
                      <span class="pagination-ellipsis">…</span>
                    } @else {
                      <button type="button" class="pagination-page-btn"
                        [class.active]="p === currentPage()"
                        [attr.aria-current]="p === currentPage() ? 'page' : null"
                        (click)="goToPage(p)">{{ p }}</button>
                    }
                  }
                  <button type="button" class="btn btn-icon pagination-arrow" (click)="nextPage()"
                    [disabled]="currentPage() >= totalPages()" [attr.aria-disabled]="currentPage() >= totalPages()"
                    [attr.aria-label]="'data_table.next_page' | translate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="9,18 15,12 9,6"/>
                    </svg>
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Vue grille -->
      @if (viewMode() === 'grid') {
        <div class="packs-grid">
          @if (loading()) {
            <app-skeleton-loader type="custom" height="400px" />
          } @else {
            @for (pack of filteredPacks(); track pack.id; let i = $index) {
              <div
                class="pack-card"
                [class.removing]="removingId() === pack.id"
                [style.animation-delay.ms]="i * 60"
              >
                <div class="pack-card-header">
                  <h3>{{ pack.name }}</h3>
                  <span class="pack-slug">{{ pack.slug }}</span>
                  @if (pack.tags?.length) {
                    <div class="pack-tags">
                      @for (tag of pack.tags; track tag) {
                        <span
                          class="tag-pill"
                          [style.background]="tagColor(tag, true)"
                          [style.color]="tagColor(tag, false)"
                        >{{ tag }}</span>
                      }
                    </div>
                  }
                </div>

                <div class="pack-card-body">
                  <p class="pack-description">{{ pack.description | slice:0:100 }}{{ pack.description.length > 100 ? '...' : '' }}</p>
                  <div class="pack-meta">
                    <span class="pack-price">{{ formatPrice(pack.prix) }}</span>
                    <span class="rating-cell">
                      <app-star-rating
                        [value]="pack.averageRating || 0"
                        [editable]="false"
                        [size]="16"
                        [color]="'warning'"
                      />
                      <span class="rating-value">{{ (pack.averageRating || 0) | number:'1.1-1' }}</span>
                    </span>
                    <span class="pack-sales">{{ countLabel('review', pack.reviewCount || 0) }}</span>
                    <span class="pack-sales">{{ countLabel('purchase', purchases()[pack.id] ?? 0) }}</span>
                  </div>
                  <span class="date-cell" [title]="pack.createdAt | formatDate:'full'">
                    <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    {{ pack.createdAt | formatDate }}
                  </span>
                </div>

                <div class="pack-card-actions">
                  <button class="btn-icon" (click)="openEditModal(pack)" [attr.title]="'admin.edit' | translate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                  <button class="btn-icon btn-danger" (click)="openDeleteModal(pack)" [attr.title]="'admin.delete' | translate" [attr.aria-label]="'admin.delete' | translate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3,6 5,6 21,6"/>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      <line x1="10" y1="11" x2="10" y2="17"/>
                      <line x1="14" y1="11" x2="14" y2="17"/>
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
          (closeEvent)="closePackModal()"
          [size]="'lg'"
        >
          <div class="pack-modal-content">
            <form #packForm="ngForm" (ngSubmit)="savePack()" class="pack-form" novalidate>
              <div class="form-group">
                <label for="packName">{{ 'admin.name' | translate }} *</label>
                <input
                  type="text"
                  id="packName"
                  [(ngModel)]="currentPack.name"
                  (ngModelChange)="onNameChange()"
                  name="name"
                  #nameModel="ngModel"
                  required
                  [placeholder]="'admin.pack_name_placeholder' | translate"
                />
                @if (nameModel.touched && nameModel.invalid) {
                  <small class="field-error">{{ 'admin.field_required' | translate }}</small>
                }
              </div>

              <div class="form-group">
                <label for="packSlug">{{ 'admin.slug' | translate }} *</label>
                <input
                  type="text"
                  id="packSlug"
                  [(ngModel)]="currentPack.slug"
                  name="slug"
                  #slugModel="ngModel"
                  required
                  pattern="^[a-z0-9-]+$"
                  [placeholder]="'admin.slug_placeholder' | translate"
                />
                <small class="hint">{{ 'admin.slug_hint' | translate }}</small>
                @if (slugModel.touched && slugModel.hasError('required')) {
                  <small class="field-error">{{ 'admin.field_required' | translate }}</small>
                }
                @if (slugModel.touched && slugModel.hasError('pattern')) {
                  <small class="field-error">{{ 'admin.slug_pattern' | translate }}</small>
                }
              </div>

              <div class="form-group">
                <label for="packDescription">{{ 'admin.description' | translate }} *</label>
                <textarea
                  id="packDescription"
                  [(ngModel)]="currentPack.description"
                  name="description"
                  #descModel="ngModel"
                  required
                  [placeholder]="'admin.description_placeholder' | translate"
                  rows="3"
                ></textarea>
                @if (descModel.touched && descModel.invalid) {
                  <small class="field-error">{{ 'admin.field_required' | translate }}</small>
                }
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
                <div class="input-suffix">
                  <input
                    type="number"
                    id="packPrice"
                    [(ngModel)]="currentPack.prix"
                    name="prix"
                    #priceModel="ngModel"
                    required
                    min="0"
                    step="0.01"
                    [placeholder]="'admin.price_placeholder' | translate"
                  />
                  <span class="suffix">€</span>
                </div>
                @if (priceModel.touched && priceModel.hasError('required')) {
                  <small class="field-error">{{ 'admin.field_required' | translate }}</small>
                }
                @if (priceModel.touched && priceModel.hasError('min')) {
                  <small class="field-error">{{ 'admin.price_min' | translate }}</small>
                }
              </div>

              <div class="form-group">
                <label for="packTags">{{ 'admin.tags' | translate }}</label>
                <input
                  type="text"
                  id="packTags"
                  [value]="currentPack.tags?.join(', ') || ''"
                  (input)="updateTags($event)"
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
                />
              </div>

              <div class="form-group">
                <label for="packContent">{{ 'admin.content' | translate }} *</label>
                <textarea
                  id="packContent"
                  [(ngModel)]="currentPack.contentPath"
                  name="contentPath"
                  #contentModel="ngModel"
                  required
                  [placeholder]="'admin.content_placeholder' | translate"
                  rows="3"
                ></textarea>
                @if (contentModel.touched && contentModel.invalid) {
                  <small class="field-error">{{ 'admin.field_required' | translate }}</small>
                }
              </div>

              <div class="form-actions">
                <button type="submit" class="btn btn-primary" [disabled]="packForm.invalid">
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
          [icon]="'trash'"
          [open]="showDeleteConfirm()"
          (confirmEvent)="confirmDelete()"
          (cancelEvent)="cancelDelete()"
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

    .header-actions .btn-primary svg {
      width: 18px;
      height: 18px;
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

    .filter-group select {
      border: none;
      background: transparent;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs);
    }

    .filter-group select:focus {
      outline: none;
    }

    /* Tableau */
    .packs-table {
      background: var(--surface);
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-light);
      overflow: hidden;
    }

    .table-scroll {
      overflow-x: auto;
    }

    .packs-table-el {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--font-size-sm);
    }

    .packs-table-el th {
      text-align: left;
      padding: var(--space-md) var(--space-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-secondary);
      background: var(--bg-tertiary);
      border-bottom: 1px solid var(--border-light);
      user-select: none;
      white-space: nowrap;
    }

    .packs-table-el th.sortable {
      cursor: pointer;
    }

    .packs-table-el th.sortable:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }

    .sort-indicator {
      display: inline-flex;
      margin-left: var(--space-xs);
      width: 14px;
      height: 14px;
      vertical-align: middle;
    }

    .sort-indicator svg {
      width: 100%;
      height: 100%;
    }

    .packs-table-el td {
      padding: var(--space-md) var(--space-lg);
      border-bottom: 1px solid var(--border-light);
      color: var(--text-primary);
      vertical-align: middle;
    }

    .pack-row {
      transition: background-color var(--transition);
    }

    .pack-row:hover {
      background: var(--surface-hover);
    }

    .pack-cell {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 220px;
    }

    .pack-name {
      font-weight: var(--font-weight-semibold);
    }

    .pack-slug {
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
    }

    .pack-tags {
      display: flex;
      gap: var(--space-xs);
      flex-wrap: wrap;
      margin-top: 2px;
    }

    .tag-pill {
      font-size: 10px;
      font-weight: var(--font-weight-medium);
      padding: 2px 8px;
      border-radius: var(--radius-full);
      white-space: nowrap;
    }

    .price-cell {
      text-align: right;
      font-weight: var(--font-weight-semibold);
      white-space: nowrap;
    }

    .rating-cell {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .rating-value {
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-sm);
      font-variant-numeric: tabular-nums;
    }

    .rating-count {
      color: var(--text-tertiary);
      font-size: var(--font-size-xs);
    }

    .achats-cell {
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    .date-cell {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: var(--font-size-xs);
      color: var(--text-tertiary);
      white-space: nowrap;
    }

    .clock-icon {
      width: 12px;
      height: 12px;
      flex-shrink: 0;
    }

    .actions-cell {
      text-align: center;
      white-space: nowrap;
    }

    .actions-cell .btn-icon {
      display: inline-flex;
    }

    .empty-state {
      padding: var(--space-xl);
      text-align: center;
      color: var(--text-secondary);
    }

    .empty-state p {
      margin: var(--space-xs) 0 0;
      font-size: var(--font-size-sm);
    }

    /* Pagination */
    .pack-pagination {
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

    @media (max-width: 600px) {
      .pack-pagination {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    /* Vue grille */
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
      margin: 0 0 var(--space-xs);
    }

    .pack-card-body {
      margin-bottom: var(--space-md);
    }

    .pack-description {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      line-height: 1.5;
      margin: var(--space-sm) 0 var(--space-md);
    }

    .pack-meta {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      flex-wrap: wrap;
      margin-bottom: var(--space-xs);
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

    .btn-icon.btn-danger svg {
      stroke: var(--danger);
    }

    .btn-icon.btn-danger:hover {
      background: color-mix(in srgb, var(--danger) 12%, transparent);
      border-radius: var(--radius);
    }

    /* Animations : lignes en fondu décalé, suppression avec glissement */
    @media (prefers-reduced-motion: no-preference) {
      .pack-row,
      .pack-card {
        animation: rowIn 0.4s ease backwards;
      }
    }

    .pack-row.removing,
    .pack-card.removing {
      animation: rowOut 0.3s ease forwards;
    }

    @keyframes rowIn {
      from { opacity: 0; transform: translateY(6px); }
    }

    @keyframes rowOut {
      to { opacity: 0; transform: translateX(24px); }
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

    .field-error {
      font-size: var(--font-size-xs);
      color: var(--danger);
    }

    /* Suffixe € à l'intérieur du champ prix */
    .input-suffix {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-suffix input {
      width: 100%;
      padding-right: 2.4em;
    }

    .input-suffix .suffix {
      position: absolute;
      right: var(--space-md);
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
export class PackListComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly statsService = inject(StatsService);
  private readonly toastService = inject(ToastService);
  private readonly translate = inject(TranslateService);

  // Données
  packs = signal<PackAdminView[]>([]);
  filteredPacks = signal<PackAdminView[]>([]);
  purchases = signal<Record<number, number>>({});
  loading = signal(true);
  allTags = signal<string[]>([]);

  // Filtres / tri / pagination
  searchQuery = '';
  tagFilter = '';
  sortPreset = 'recent';
  sortKey = signal<string>('createdAt');
  sortDir = signal<'asc' | 'desc'>('desc');
  currentPage = signal(1);
  /** Taille de page : préférence localStorage, défaut 10 */
  pageSize = signal<number>(10);
  private static readonly PAGE_SIZE_KEY = 'data_table.pageSize';
  private static readonly PAGE_SIZES = [10, 25, 50];

  // Mode d'affichage
  viewMode = signal<'table' | 'grid'>('table');

  // Colonnes du tableau
  readonly columns: PackColumn[] = [
    { key: 'name', header: 'admin.pack', sortable: true },
    { key: 'prix', header: 'admin.packs.price', sortable: true, align: 'right', width: '110px' },
    { key: 'averageRating', header: 'admin.rating', sortable: true, align: 'center', width: '180px' },
    { key: 'sales', header: 'admin.purchases', sortable: true, align: 'center', width: '90px' },
    { key: 'createdAt', header: 'admin.created_at', sortable: true, width: '180px' },
    { key: 'actions', header: 'admin.actions', sortable: false, align: 'center', width: '110px' }
  ];

  // Modal
  showPackModal = signal(false);
  showDeleteConfirm = signal(false);
  modalTitle = signal('');
  isEditMode = signal(false);

  // Pack en cours d'édition
  currentPack: PackAdminView = {
    id: 0,
    slug: '',
    name: '',
    description: '',
    prix: 0
  };

  // Pack à supprimer
  packToDelete: PackAdminView | null = null;
  deleteImpact = signal<PackDeleteImpact | null>(null);
  removingId = signal<number | null>(null);

  paginatedPacks = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredPacks().slice(start, start + this.pageSize());
  });

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredPacks().length / this.pageSize()))
  );

  /** Numéros de pages : tous si <= 7, sinon fenêtre autour de la page active avec ellipses */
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

  async ngOnInit(): Promise<void> {
    this.pageSize.set(this.readStoredPageSize() ?? 10);
    await this.loadPacks();
    void this.loadPurchases();
  }

  async loadPacks(): Promise<void> {
    this.loading.set(true);
    try {
      const packs = await this.adminService.getAllPacksAdmin().toPromise();
      this.packs.set(packs || []);
      const tags = Array.from(new Set((packs || []).flatMap(p => p.tags || []).filter(t => t && t.trim() !== '')));
      this.allTags.set(tags);
      this.applyFilters();
    } catch (error) {
      console.error('Error loading packs:', error);
      this.toastService.showError(this.translate.instant('admin.load_error'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Nombre d'acheteurs par pack (GET /api/admin/dashboard/packs/stats) */
  async loadPurchases(): Promise<void> {
    try {
      const stats = await this.statsService.getPackStats().toPromise();
      const map: Record<number, number> = {};
      for (const s of stats || []) {
        map[s.packId] = s.salesCount;
      }
      this.purchases.set(map);
    } catch (error) {
      console.error('Error loading pack purchases:', error);
    }
  }

  // ============ Filtres / tri / pagination ============

  onFilterChange(): void {
    this.currentPage.set(1);
    this.applyFilters();
  }

  onSortPresetChange(): void {
    switch (this.sortPreset) {
      case 'sales': this.sortKey.set('sales'); this.sortDir.set('desc'); break;
      case 'rating': this.sortKey.set('averageRating'); this.sortDir.set('desc'); break;
      case 'price_asc': this.sortKey.set('prix'); this.sortDir.set('asc'); break;
      case 'price_desc': this.sortKey.set('prix'); this.sortDir.set('desc'); break;
      case 'recent':
      default: this.sortKey.set('createdAt'); this.sortDir.set('desc'); break;
    }
    this.onFilterChange();
  }

  toggleSort(key: string): void {
    if (this.sortKey() === key) {
      this.sortDir.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
    }
    this.onFilterChange();
  }

  applyFilters(): void {
    let filtered = [...this.packs()];

    if (this.searchQuery && this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(pack =>
        pack.name.toLowerCase().includes(query) ||
        pack.description.toLowerCase().includes(query) ||
        (pack.tags && pack.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }

    if (this.tagFilter && this.tagFilter.trim()) {
      filtered = filtered.filter(pack => pack.tags?.includes(this.tagFilter));
    }

    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      const va = this.sortValue(a, key);
      const vb = this.sortValue(b, key);
      if (va === vb) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });

    this.filteredPacks.set(filtered);
    // Si la page courante dépasse (ex. suppression sur la dernière page), recule d'une page
    const total = this.totalPages();
    if (this.currentPage() > total) {
      this.currentPage.set(Math.max(1, total));
    }
  }

  private sortValue(pack: PackAdminView, key: string): string | number | null {
    switch (key) {
      case 'name': return pack.name?.toLowerCase() ?? '';
      case 'prix': return pack.prix ?? 0;
      case 'averageRating': return pack.averageRating ?? 0;
      case 'sales': return this.purchases()[pack.id] ?? 0;
      case 'createdAt': return pack.createdAt ? new Date(pack.createdAt).getTime() : null;
      default: return null;
    }
  }

  pageFrom(): number {
    return this.filteredPacks().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  pageTo(): number {
    return Math.min(this.currentPage() * this.pageSize(), this.filteredPacks().length);
  }

  prevPage(): void {
    if (this.currentPage() > 1) this.currentPage.update(p => p - 1);
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) this.currentPage.update(p => p + 1);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) this.currentPage.set(page);
  }

  changePageSize(size: number): void {
    if (!PackListComponent.PAGE_SIZES.includes(size)) return;
    this.pageSize.set(size);
    try {
      localStorage.setItem(PackListComponent.PAGE_SIZE_KEY, String(size));
    } catch { /* stockage indisponible */ }
    this.currentPage.set(1);
  }

  private readStoredPageSize(): number | null {
    try {
      const v = Number(localStorage.getItem(PackListComponent.PAGE_SIZE_KEY));
      return PackListComponent.PAGE_SIZES.includes(v) ? v : null;
    } catch {
      return null;
    }
  }

  toggleView(mode: 'table' | 'grid'): void {
    this.viewMode.set(mode);
  }

  // ============ Modal création / édition ============

  openCreateModal(): void {
    this.isEditMode.set(false);
    this.modalTitle.set(this.translate.instant('admin.create_pack'));
    this.currentPack = {
      id: 0,
      slug: '',
      name: '',
      description: '',
      prix: 0,
      tags: [],
      version: '1.0.0',
      contentPath: '',
      averageRating: 0,
      reviewCount: 0,
      createdAt: ''
    };
    this.showPackModal.set(true);
  }

  openEditModal(pack: PackAdminView): void {
    this.isEditMode.set(true);
    this.modalTitle.set(this.translate.instant('admin.edit_pack'));
    this.currentPack = { ...pack };
    this.showPackModal.set(true);
  }

  closePackModal(): void {
    this.showPackModal.set(false);
  }

  savePack(): void {
    if (!this.isFormValid()) return;

    const packData = {
      name: this.currentPack.name || '',
      slug: this.currentPack.slug || '',
      description: this.currentPack.description || '',
      prix: this.currentPack.prix || 0,
      tags: this.currentPack.tags?.join(', ') || '',
      extrait: this.currentPack.extrait || '',
      contentPath: this.currentPack.contentPath || '',
      version: this.currentPack.version || '1.0.0'
    };

    if (this.isEditMode()) {
      this.adminService.updatePack(this.currentPack.id, packData).subscribe({
        next: (saved) => {
          // Mise à jour de la liste sans recharger
          this.packs.update(list => list.map(p => (p.id === saved.id ? { ...p, ...saved } : p)));
          this.applyFilters();
          this.toastService.showSuccess(this.translate.instant('admin.pack_updated'));
          this.closePackModal();
        },
        error: (err) => {
          this.toastService.showError(this.apiErrorMessage(err, 'admin.error_saving_pack'));
          console.error('Error updating pack:', err);
        }
      });
    } else {
      this.adminService.createPack(packData).subscribe({
        next: (saved) => {
          this.packs.update(list => [saved, ...list]);
          this.applyFilters();
          this.toastService.showSuccess(this.translate.instant('admin.pack_created'));
          this.closePackModal();
        },
        error: (err) => {
          this.toastService.showError(this.apiErrorMessage(err, 'admin.error_saving_pack'));
          console.error('Error creating pack:', err);
        }
      });
    }
  }

  // ============ Suppression ============

  openDeleteModal(pack: PackAdminView): void {
    this.packToDelete = pack;
    this.deleteImpact.set(null);
    this.showDeleteConfirm.set(true);
    void this.loadDeleteImpact(pack.id);
  }

  async loadDeleteImpact(packId: number): Promise<void> {
    try {
      const impact = await this.adminService.getDeleteImpact(packId).toPromise();
      this.deleteImpact.set(impact ?? null);
    } catch (error) {
      // Endpoint indisponible : on affichera seulement le nom du pack
      this.deleteImpact.set(null);
      console.error('Error loading delete impact:', error);
    }
  }

  deleteWarning(): string {
    const pack = this.packToDelete;
    if (!pack) return '';
    const impact = this.deleteImpact();
    if (impact && impact.buyerCount > 0) {
      return this.translate.instant('admin.delete_pack_warning', { count: impact.buyerCount });
    }
    return this.translate.instant('admin.delete_pack_message', { name: pack.name });
  }

  confirmDelete(): void {
    const pack = this.packToDelete;
    if (!pack) return;

    // Animation de glissement avant mise à jour de la liste
    this.removingId.set(pack.id);
    this.adminService.deletePack(pack.id).subscribe({
      next: () => {
        setTimeout(() => {
          this.packs.update(list => list.filter(p => p.id !== pack.id));
          this.applyFilters();
          this.removingId.set(null);
        }, 300);
        this.toastService.showSuccess(this.translate.instant('admin.pack_deleted'));
        this.cancelDelete();
      },
      error: (err) => {
        this.removingId.set(null);
        this.toastService.showError(this.apiErrorMessage(err, 'admin.error_deleting_pack'));
        console.error('Error deleting pack:', err);
      }
    });
  }

  cancelDelete(): void {
    this.showDeleteConfirm.set(false);
    this.packToDelete = null;
    this.deleteImpact.set(null);
  }

  // ============ Utilitaires ============

  updateTags(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.currentPack.tags = input.value.split(',').map(t => t.trim()).filter(t => t);
  }

  isFormValid(): boolean {
    return !!this.currentPack.name?.trim() &&
           !!this.currentPack.slug?.trim() &&
           /^[a-z0-9-]+$/.test(this.currentPack.slug) &&
           (this.currentPack.prix ?? 0) >= 0 &&
           !!this.currentPack.description?.trim() &&
           !!this.currentPack.contentPath?.trim();
  }

  /** Génère le slug depuis le nom à la saisie (mode création) */
  onNameChange(): void {
    if (!this.isEditMode()) {
      this.generateSlug();
    }
  }

  generateSlug(): void {
    if (this.currentPack.name) {
      this.currentPack.slug = this.currentPack.name
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
    }
  }

  /** Message d'erreur renvoyé par le back (400/409...) pour le toast */
  apiErrorMessage(err: unknown, fallbackKey: string): string {
    const e = (err as { error?: unknown })?.error;
    if (e && typeof e === 'object' && typeof (e as { message?: unknown }).message === 'string' && (e as { message: string }).message) {
      return (e as { message: string }).message;
    }
    if (typeof e === 'string' && e) {
      return e;
    }
    return this.translate.instant(fallbackKey);
  }

  /** "12,00 €" */
  formatPrice(prix: number | undefined): string {
    return `${(prix ?? 0).toFixed(2).replace('.', ',')} €`;
  }

  /** Pluriel localisé : "1 achat" / "2 achats", "1 avis" / "2 avis" */
  countLabel(kind: 'purchase' | 'review', count: number): string {
    const form = count === 1 ? 'one' : 'other';
    return this.translate.instant(`admin.${kind}_${form}`, { count });
  }

  /** Couleur de pastille de tag dérivée du tag (hash -> HSL) */
  tagColor(tag: string, background: boolean): string {
    let hash = 0;
    for (let i = 0; i < tag.length; i++) {
      hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
    }
    const hue = hash % 360;
    return background ? `hsl(${hue}, 70%, 92%)` : `hsl(${hue}, 65%, 35%)`;
  }

  getCurrency(): string {
    return '€';
  }
}
