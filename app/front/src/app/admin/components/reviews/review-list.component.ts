import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AdminService, AdminReviewView, PackAdminView } from '../../admin.service';
import { ModalComponent } from '../shared/modal.component';
import { BadgeComponent } from '../shared/badge.component';
import { StarRatingComponent } from '../shared/star-rating.component';
import { SkeletonLoaderComponent } from '../shared/skeleton-loader.component';
import { EmptyStateComponent } from '../shared/empty-state.component';
import { ToastService } from '../shared/toast.service';
import { FormatDatePipe } from '../../../shared/pipes/format-date.pipe';
import { ReviewReplyDialogComponent } from './review-reply-dialog.component';

type FilterKey = 'all' | 'unanswered' | 'low';
type SortKey = 'recent' | 'oldest' | 'rating_desc' | 'rating_asc';
type ConfirmAction = 'deleteReview' | 'deleteReply';

/**
 * Page admin de modération des avis : liste en cartes, filtres, réponses admin.
 * Les messages privés entre clients ne transitent jamais par ces endpoints.
 */
@Component({
  selector: 'app-review-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    TranslateModule,
    ModalComponent,
    BadgeComponent,
    StarRatingComponent,
    SkeletonLoaderComponent,
    EmptyStateComponent,
    FormatDatePipe,
    ReviewReplyDialogComponent
  ],
  template: `
    <div class="review-list">
      <!-- En-tête -->
      <div class="review-list-header">
        <div class="header-content">
          <h1>{{ 'admin.reviews.title' | translate }}</h1>
          <p class="header-subtitle">{{ 'admin.reviews.subtitle' | translate }}</p>
        </div>
      </div>

      <!-- Cartes de résumé -->
      <div class="stats-cards">
        <div class="stat-card">
          <span class="stat-value">{{ stats().total }}</span>
          <span class="stat-label">{{ 'admin.reviews.total' | translate }}</span>
        </div>
        <div class="stat-card" [class.warn]="stats().unanswered > 0">
          <span class="stat-value">{{ stats().unanswered }}</span>
          <span class="stat-label">{{ 'admin.reviews.unanswered' | translate }}</span>
        </div>
        <div class="stat-card">
          <span class="stat-value rating-value">
            {{ stats().avg | number:'1.1-1' }}
            <app-star-rating [value]="stats().avg" [editable]="false" [size]="16" color="warning" />
          </span>
          <span class="stat-label">{{ 'admin.reviews.avg_rating' | translate }}</span>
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
            [ngModel]="searchQuery()"
            [placeholder]="'admin.reviews.search_placeholder' | translate"
            (ngModelChange)="searchQuery.set($event); debounceSearch()"
          />
        </div>

        <div class="filter-group segmented">
          <button
            type="button"
            class="seg-btn"
            [class.active]="filter() === 'all'"
            (click)="setFilter('all')"
          >{{ 'admin.reviews.filter_all' | translate }}</button>
          <button
            type="button"
            class="seg-btn"
            [class.active]="filter() === 'unanswered'"
            (click)="setFilter('unanswered')"
          >{{ 'admin.reviews.filter_unanswered' | translate }}</button>
          <button
            type="button"
            class="seg-btn"
            [class.active]="filter() === 'low'"
            (click)="setFilter('low')"
          >{{ 'admin.reviews.filter_low' | translate }}</button>
        </div>

        <div class="filter-group">
          <select
            [ngModel]="packFilter()"
            (ngModelChange)="packFilter.set($event); applyFilters()"
            [attr.aria-label]="'admin.reviews.all_packs' | translate"
          >
            <option value="">{{ 'admin.reviews.all_packs' | translate }}</option>
            @for (p of packs(); track p.id) {
              <option [value]="p.id">{{ p.name }}</option>
            }
          </select>
        </div>

        <div class="filter-group">
          <select
            [ngModel]="sort()"
            (ngModelChange)="sort.set($event); applyFilters()"
            [attr.aria-label]="'admin.reviews.sort' | translate"
          >
            <option value="recent">{{ 'admin.reviews.sort_recent' | translate }}</option>
            <option value="oldest">{{ 'admin.reviews.sort_oldest' | translate }}</option>
            <option value="rating_desc">{{ 'admin.reviews.sort_rating_desc' | translate }}</option>
            <option value="rating_asc">{{ 'admin.reviews.sort_rating_asc' | translate }}</option>
          </select>
        </div>

        @if (hasActiveFilters()) {
          <button type="button" class="btn btn-secondary btn-sm" (click)="resetFilters()">
            {{ 'admin.reset' | translate }}
          </button>
        }
      </div>

      <!-- Liste -->
      @if (loading()) {
        <div class="cards-stack">
          @for (s of [1, 2, 3]; track s) {
            <app-skeleton-loader type="card" [count]="1" />
          }
        </div>
      } @else if (reviews().length === 0) {
        <app-empty-state
          illustration="reviews"
          [title]="'admin.reviews.empty' | translate"
          [message]="'admin.reviews.empty_message' | translate"
        />
      } @else if (pageItems().length === 0) {
        <app-empty-state
          illustration="search"
          [title]="'admin.reviews.no_match' | translate"
          [message]="'admin.reviews.no_match_message' | translate"
        />
      } @else {
        <div class="cards-stack">
          @for (r of pageItems(); track r.id; let i = $index) {
            <article
              class="review-card"
              [class.removing]="isRemoving(r.id)"
              [style.animation-delay.ms]="i * 60"
            >
              <div class="card-top">
                <a class="author" [routerLink]="['/admin/users', r.userId, 'orders']">
                  <span class="avatar" [style.background]="avatarColor(r.userEmail)">
                    {{ initial(r.userEmail) }}
                  </span>
                  <span class="author-email">{{ r.userEmail }}</span>
                </a>
                <a class="pack-badge" [routerLink]="['/admin/packs', r.packId]">{{ r.packName }}</a>
                <span class="date-cell" [title]="r.createdAt | formatDate:'full'">
                  <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {{ r.createdAt | formatDate }}
                </span>
              </div>

              <div class="card-rating">
                <app-star-rating [value]="r.rating" [editable]="false" [size]="16" color="warning" />
                <span class="rating-num">{{ r.rating }}/5</span>
                <app-badge [variant]="r.adminReply ? 'success' : 'warning'" size="sm" class="status-badge">
                  {{ (r.adminReply ? 'admin.reviews.replied' : 'admin.reviews.no_reply') | translate }}
                </app-badge>
              </div>

              @if (r.comment) {
                <p class="comment">{{ r.comment }}</p>
              }

              @if (r.adminReply) {
                <div class="admin-reply">
                  <div class="reply-head">
                    <app-badge variant="info" size="sm">
                      {{ 'admin.reviews.team_reply' | translate }}
                    </app-badge>
                    <span class="date-cell" [title]="(r.adminReplyAt || r.repliedAt) | formatDate:'full'">
                      <svg class="clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                      </svg>
                      {{ (r.adminReplyAt || r.repliedAt) | formatDate }}
                    </span>
                  </div>
                  <p class="reply-text">{{ r.adminReply }}</p>
                  <div class="reply-actions">
                    <button type="button" class="btn btn-sm btn-secondary" (click)="openEditReply(r)">
                      {{ 'admin.edit' | translate }}
                    </button>
                    <button type="button" class="btn-icon-ghost-danger" (click)="askDeleteReply(r)" [attr.aria-label]="'admin.reviews.delete_reply' | translate" [title]="'admin.reviews.delete_reply' | translate">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                  </div>
                </div>
              }

              <div class="card-actions">
                @if (!r.adminReply) {
                  <button type="button" class="btn btn-sm btn-primary" (click)="openReply(r)">
                    {{ 'admin.reviews.reply' | translate }}
                  </button>
                }
                <button type="button" class="btn-icon-ghost-danger" (click)="askDeleteReview(r)" [attr.aria-label]="'admin.reviews.delete_review' | translate" [title]="'admin.reviews.delete_review' | translate">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              </div>
            </article>
          }
        </div>

        <!-- Pagination (même style que le DataTable) -->
        <div class="data-table-pagination">
          <div class="pagination-info">
            {{ 'data_table.showing_of' | translate:{ from: pageFrom(), to: pageTo(), total: filtered().length } }}
          </div>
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
              <button
                type="button"
                class="btn btn-icon pagination-arrow"
                (click)="prevPage()"
                [disabled]="page() === 1"
                [attr.aria-disabled]="page() === 1"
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
                    [class.active]="p === page()"
                    [attr.aria-current]="p === page() ? 'page' : null"
                    (click)="goToPage(p)"
                  >{{ p }}</button>
                }
              }
              <button
                type="button"
                class="btn btn-icon pagination-arrow"
                (click)="nextPage()"
                [disabled]="page() >= totalPages()"
                [attr.aria-disabled]="page() >= totalPages()"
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

      <!-- Pop-up de réponse -->
      @if (replyTarget()) {
        <app-review-reply-dialog
          [review]="replyTarget()!"
          [editMode]="replyEditMode()"
          (saved)="onReplySaved($event)"
          (cancelled)="closeReplyDialog()"
        />
      }

      <!-- Pop-up de confirmation -->
      @if (confirmTarget()) {
        <app-modal
          [open]="true"
          [title]="(confirmAction() === 'deleteReview' ? 'admin.reviews.confirm_delete_review_title' : 'admin.reviews.confirm_delete_reply_title') | translate"
          size="sm"
          [cancelText]="'admin.cancel' | translate"
          [confirmText]="'admin.delete' | translate"
          (closeEvent)="confirmTarget.set(null)"
          (confirmEvent)="executeConfirmed()"
        >
          <p class="confirm-message">
            @if (confirmAction() === 'deleteReview') {
              {{ 'admin.reviews.confirm_delete_review_message' | translate:{ email: confirmTarget()!.userEmail, pack: confirmTarget()!.packName } }}
            } @else {
              {{ 'admin.reviews.confirm_delete_reply_message' | translate }}
            }
          </p>
        </app-modal>
      }
    </div>
  `,
  styles: [`
    .review-list {
      padding: var(--space-xl);
      max-width: 1100px;
      margin: 0 auto;
    }

    .review-list-header {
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

    /* --- Cartes de résumé --- */
    .stats-cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-lg);
      margin-bottom: var(--space-xl);
    }

    .stat-card {
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      box-shadow: var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.05));
      transition: transform var(--transition), box-shadow var(--transition);
      animation: fadeInUp 0.4s ease-out both;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
    }

    .stat-card.warn .stat-value {
      color: var(--warning-500);
    }

    .stat-value {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      display: inline-flex;
      align-items: center;
      gap: var(--space-sm);
    }

    .stat-label {
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }

    /* --- Filtres --- */
    .filters-panel {
      display: flex;
      gap: var(--space-md);
      margin-bottom: var(--space-xl);
      flex-wrap: wrap;
      align-items: center;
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
      min-width: 220px;
    }

    .search-group svg {
      width: 18px;
      height: 18px;
      color: var(--text-secondary);
      flex-shrink: 0;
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

    .segmented {
      padding: var(--space-xs);
      gap: var(--space-xs);
    }

    .seg-btn {
      border: none;
      background: transparent;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
      padding: var(--space-xs) var(--space-sm);
      border-radius: var(--radius);
      cursor: pointer;
      transition: all var(--transition);
      white-space: nowrap;
    }

    .seg-btn:hover {
      color: var(--text-primary);
      background: var(--surface-hover);
    }

    .seg-btn.active {
      background: linear-gradient(135deg, var(--accent-500, #6366f1), var(--accent-cyan, #06b6d4));
      color: #fff;
      font-weight: var(--font-weight-semibold);
    }

    /* --- Cartes d'avis --- */
    .cards-stack {
      display: flex;
      flex-direction: column;
      gap: var(--space-lg);
    }

    .review-card {
      background: var(--surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: var(--space-lg);
      box-shadow: var(--shadow-sm, 0 1px 2px rgba(0,0,0,0.05));
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
      animation: fadeInUp 0.4s ease-out both;
      transition: transform var(--transition), box-shadow var(--transition);
    }

    .review-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
    }

    .review-card.removing {
      animation: slideOut 0.3s ease-in forwards;
    }

    .card-top {
      display: flex;
      align-items: center;
      gap: var(--space-md);
      flex-wrap: wrap;
    }

    .author {
      display: inline-flex;
      align-items: center;
      gap: var(--space-sm);
      text-decoration: none;
      color: var(--text-primary);
    }

    .author:hover .author-email {
      color: var(--accent-500);
      text-decoration: underline;
    }

    .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-weight: 700;
      font-size: var(--font-size-sm);
      flex-shrink: 0;
    }

    .author-email {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .pack-badge {
      background: var(--bg-tertiary);
      border: 1px solid var(--border-light);
      color: var(--text-secondary);
      border-radius: 999px;
      padding: 2px var(--space-sm);
      font-size: var(--font-size-xs, 12px);
      text-decoration: none;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 260px;
    }

    .pack-badge:hover {
      color: var(--accent-500);
      border-color: var(--accent-500);
    }

    .date-cell {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      gap: var(--space-xs);
      color: var(--text-tertiary);
      font-size: var(--font-size-xs, 12px);
    }

    .clock-icon {
      width: 14px;
      height: 14px;
    }

    .card-rating {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }

    .rating-num {
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
    }

    .status-badge {
      margin-left: auto;
    }

    .comment {
      margin: 0;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      line-height: 1.6;
      white-space: pre-wrap;
    }

    /* --- Bloc réponse admin --- */
    .admin-reply {
      background: var(--bg-tertiary);
      border-left: 3px solid var(--accent-500, #6366f1);
      border-radius: var(--radius);
      padding: var(--space-md);
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
      margin-left: var(--space-lg);
    }

    .reply-head {
      display: flex;
      align-items: center;
      gap: var(--space-sm);
    }

    .reply-text {
      margin: 0;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      line-height: 1.5;
      white-space: pre-wrap;
    }

    .reply-actions {
      display: flex;
      gap: var(--space-sm);
      justify-content: flex-end;
    }

    .card-actions {
      display: flex;
      gap: var(--space-sm);
      justify-content: flex-end;
      border-top: 1px solid var(--border-light);
      padding-top: var(--space-sm);
    }

    .confirm-message {
      margin: 0;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      line-height: 1.5;
    }

    /* --- Pagination (style DataTable) --- */
    .data-table-pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-md);
      padding: var(--space-md) var(--space-lg);
      border-top: 1px solid var(--border-light);
      margin-top: var(--space-lg);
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

    /* Bouton suppression discret : gris, rouge uniquement au survol */
    .btn-icon-ghost-danger {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: none;
      border-radius: 9px;
      background: transparent;
      color: var(--text-tertiary, #9ca3af);
      cursor: pointer;
      transition: color 0.2s ease, background-color 0.2s ease;
    }

    .btn-icon-ghost-danger:hover {
      color: var(--danger, #dc2626);
      background: rgba(220, 38, 38, 0.1);
    }

    .btn-icon-ghost-danger:focus-visible {
      outline: 2px solid var(--danger, #dc2626);
      outline-offset: 1px;
    }

    .btn-icon-ghost-danger svg {
      width: 16px;
      height: 16px;
      flex: none;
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

    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes slideOut {
      from { opacity: 1; transform: translateX(0); }
      to { opacity: 0; transform: translateX(40px); }
    }

    @media (max-width: 600px) {
      .review-list {
        padding: var(--space-md);
      }
      .stats-cards {
        grid-template-columns: 1fr;
      }
      .data-table-pagination {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .review-card,
      .stat-card {
        animation: none;
      }
      .review-card:hover,
      .stat-card:hover {
        transform: none;
      }
      .review-card.removing {
        animation: none;
        opacity: 0;
      }
    }
  `]
})
export class ReviewListComponent implements OnInit {
  private static readonly PAGE_SIZE_KEY = 'admin_reviews.pageSize';

  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly translate = inject(TranslateService);

  readonly reviews = signal<AdminReviewView[]>([]);
  readonly packs = signal<PackAdminView[]>([]);
  readonly loading = signal(true);

  readonly searchQuery = signal('');
  readonly filter = signal<FilterKey>('all');
  readonly packFilter = signal<string>('');
  readonly sort = signal<SortKey>('recent');
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly removingIds = signal<Set<number>>(new Set());
  readonly replyTarget = signal<AdminReviewView | null>(null);
  readonly replyEditMode = signal(false);
  readonly confirmTarget = signal<AdminReviewView | null>(null);
  readonly confirmAction = signal<ConfirmAction>('deleteReview');

  private searchTimeout: any;

  readonly filtered = computed<AdminReviewView[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const f = this.filter();
    const packId = this.packFilter();
    let list = this.reviews().filter(r => {
      if (f === 'unanswered' && r.adminReply) return false;
      if (f === 'low' && r.rating > 2) return false;
      if (packId && String(r.packId) !== packId) return false;
      if (q) {
        const hay = `${r.userEmail} ${r.packName} ${r.comment ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const s = this.sort();
    list = [...list].sort((a, b) => {
      switch (s) {
        case 'oldest': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'rating_desc': return b.rating - a.rating;
        case 'rating_asc': return a.rating - b.rating;
        default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    return list;
  });

  readonly stats = computed(() => {
    const all = this.reviews();
    const total = all.length;
    const unanswered = all.filter(r => !r.adminReply).length;
    const avg = total ? all.reduce((s, r) => s + r.rating, 0) / total : 0;
    return { total, unanswered, avg };
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));

  readonly pageItems = computed(() => {
    const size = this.pageSize();
    const p = Math.min(this.page(), this.totalPages());
    return this.filtered().slice((p - 1) * size, p * size);
  });

  readonly pageNumbers = computed<(number | '…')[]>(() => {
    const total = this.totalPages();
    const current = Math.min(this.page(), total);
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | '…')[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('…');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < total - 1) pages.push('…');
    pages.push(total);
    return pages;
  });

  readonly hasActiveFilters = computed(() =>
    this.searchQuery().trim() !== '' || this.filter() !== 'all' || this.packFilter() !== '' || this.sort() !== 'recent'
  );

  ngOnInit(): void {
    this.pageSize.set(this.readStoredPageSize() ?? 10);
    this.load();
    this.admin.getAllPacksAdmin().subscribe({
      next: (packs) => this.packs.set(packs),
      error: () => { /* le sélecteur de pack reste vide, la liste fonctionne quand même */ }
    });
  }

  load(): void {
    this.loading.set(true);
    this.admin.adminReviews().subscribe({
      next: (data) => {
        this.reviews.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.showError(this.apiErrorMessage(err, 'admin.load_error'));
      }
    });
  }

  debounceSearch(): void {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.applyFilters(), 300);
  }

  setFilter(f: FilterKey): void {
    this.filter.set(f);
    this.applyFilters();
  }

  applyFilters(): void {
    this.page.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.filter.set('all');
    this.packFilter.set('');
    this.sort.set('recent');
    this.page.set(1);
  }

  pageFrom(): number {
    const total = this.filtered().length;
    return total === 0 ? 0 : (Math.min(this.page(), this.totalPages()) - 1) * this.pageSize() + 1;
  }

  pageTo(): number {
    return Math.min(Math.min(this.page(), this.totalPages()) * this.pageSize(), this.filtered().length);
  }

  goToPage(p: number | '…'): void {
    if (p === '…') return;
    this.page.set(p);
  }

  prevPage(): void {
    if (this.page() > 1) this.page.update(p => p - 1);
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) this.page.update(p => p + 1);
  }

  changePageSize(size: number): void {
    this.pageSize.set(size);
    localStorage.setItem(ReviewListComponent.PAGE_SIZE_KEY, String(size));
    this.page.set(1);
  }

  private readStoredPageSize(): number | null {
    try {
      const v = Number(localStorage.getItem(ReviewListComponent.PAGE_SIZE_KEY));
      return v === 10 || v === 25 || v === 50 ? v : null;
    } catch {
      return null;
    }
  }

  // --- Réponses ---

  openReply(r: AdminReviewView): void {
    this.replyEditMode.set(false);
    this.replyTarget.set(r);
  }

  openEditReply(r: AdminReviewView): void {
    this.replyEditMode.set(true);
    this.replyTarget.set(r);
  }

  closeReplyDialog(): void {
    this.replyTarget.set(null);
  }

  onReplySaved(updated: AdminReviewView): void {
    this.reviews.update(list => list.map(r => (r.id === updated.id ? { ...r, ...updated } : r)));
    this.replyTarget.set(null);
  }

  askDeleteReply(r: AdminReviewView): void {
    this.confirmAction.set('deleteReply');
    this.confirmTarget.set(r);
  }

  askDeleteReview(r: AdminReviewView): void {
    this.confirmAction.set('deleteReview');
    this.confirmTarget.set(r);
  }

  executeConfirmed(): void {
    const target = this.confirmTarget();
    if (!target) return;
    if (this.confirmAction() === 'deleteReply') {
      this.admin.deleteReviewReply(target.id).subscribe({
        next: () => {
          this.reviews.update(list =>
            list.map(r => (r.id === target.id ? { ...r, adminReply: null, adminReplyAt: null, repliedAt: null } : r))
          );
          this.toast.showSuccess(this.translate.instant('admin.reviews.reply_deleted'));
          this.confirmTarget.set(null);
        },
        error: (err) => {
          this.toast.showError(this.apiErrorMessage(err, 'admin.reviews.reply_error'));
          this.confirmTarget.set(null);
        }
      });
    } else {
      this.removingIds.update(set => new Set(set).add(target.id));
      this.admin.deleteReview(target.id).subscribe({
        next: () => {
          setTimeout(() => {
            this.reviews.update(list => list.filter(r => r.id !== target.id));
            this.removingIds.update(set => {
              const next = new Set(set);
              next.delete(target.id);
              return next;
            });
            // Si la dernière page devient vide, reculer d'une page
            if (this.pageItems().length === 0 && this.page() > 1) this.page.update(p => p - 1);
          }, 300);
          this.toast.showSuccess(this.translate.instant('admin.reviews.review_deleted'));
          this.confirmTarget.set(null);
        },
        error: (err) => {
          this.removingIds.update(set => {
            const next = new Set(set);
            next.delete(target.id);
            return next;
          });
          this.toast.showError(this.apiErrorMessage(err, 'admin.reviews.review_error'));
          this.confirmTarget.set(null);
        }
      });
    }
  }

  isRemoving(id: number): boolean {
    return this.removingIds().has(id);
  }

  // --- Helpers ---

  initial(email: string): string {
    return email ? email.charAt(0).toUpperCase() : '?';
  }

  avatarColor(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
    }
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  private apiErrorMessage(err: any, fallbackKey: string): string {
    return err?.error?.message || this.translate.instant(fallbackKey);
  }
}
