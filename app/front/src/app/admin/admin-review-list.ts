import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AdminService, AdminReviewView } from './admin.service';

@Component({
  selector: 'app-admin-review-list',
  imports: [DatePipe, RouterLink, TranslateModule],
  template: `
    <h2>{{ 'admin.reviews.title' | translate }}</h2>
    @if (loading()) {
      <p class="loading">{{ 'loading' | translate }}</p>
    } @else if (reviews().length === 0) {
      <p class="info">{{ 'admin.reviews.empty' | translate }}</p>
    } @else {
      <div class="admin-review-list">
        @for (r of reviews(); track r.id) {
          <div class="review">
            <div class="review-header">
              <span>
                <strong>{{ r.userEmail }}</strong>
                {{ 'admin.reviews.on' | translate }}
                <a [routerLink]="['/packs', r.packSlug]">{{ r.packName }}</a>
              </span>
              <span>{{ r.createdAt | date:'short' }}</span>
            </div>
            <div class="review-rating">{{ stars(r.rating) }}</div>
            @if (r.comment) {
              <p class="review-comment">{{ r.comment }}</p>
            }
            <div class="review-actions">
              <button class="btn-delete" (click)="remove(r)">{{ 'delete' | translate }}</button>
            </div>
          </div>
        }
      </div>
    }
  `
})
export class AdminReviewList implements OnInit {
  private readonly admin = inject(AdminService);
  readonly reviews = signal<AdminReviewView[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.admin.adminReviews().subscribe({
      next: (data) => { this.reviews.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  stars(n: number): string {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  remove(r: AdminReviewView): void {
    if (!confirm('admin.reviews.confirm_delete')) return;
    this.admin.deleteReview(r.id).subscribe(() => this.refresh());
  }
}
