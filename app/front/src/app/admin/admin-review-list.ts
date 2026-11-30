import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService, AdminReviewView } from './admin.service';

@Component({
  selector: 'app-admin-review-list',
  imports: [DatePipe, RouterLink],
  template: `
    <h2>Modération des avis</h2>
    @if (loading()) {
      <p class="loading">Chargement…</p>
    } @else if (reviews().length === 0) {
      <p class="info">Aucun avis à modérer.</p>
    } @else {
      <div class="admin-review-list">
        @for (r of reviews(); track r.id) {
          <div class="review">
            <div class="review-header">
              <span>
                <strong>{{ r.userEmail }}</strong>
                sur
                <a [routerLink]="['/packs', r.packSlug]">{{ r.packName }}</a>
              </span>
              <span>{{ r.createdAt | date:'short' }}</span>
            </div>
            <div class="review-rating">{{ stars(r.rating) }}</div>
            @if (r.comment) {
              <p class="review-comment">{{ r.comment }}</p>
            }
            <div class="review-actions">
              <button class="btn-delete" (click)="remove(r)">Supprimer</button>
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
    if (!confirm(`Supprimer l'avis de ${r.userEmail} sur « ${r.packName} » ?`)) return;
    this.admin.deleteReview(r.id).subscribe(() => this.refresh());
  }
}
