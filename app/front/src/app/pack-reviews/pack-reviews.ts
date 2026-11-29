import { Component, OnInit, inject, input, signal, effect, output } from '@angular/core';
import { ReviewService, ReviewView } from '../review.service';
import { DatePipe } from '@angular/common';
import { AuthService } from '../auth/auth.service';
import { Router } from '@angular/router';
import { ReviewComment } from '../review-comment/review-comment';

@Component({
  selector: 'app-pack-reviews',
  imports: [DatePipe, ReviewComment],
  templateUrl: './pack-reviews.html',
  standalone: true
})
export class PackReviews implements OnInit {
  private readonly reviewService = inject(ReviewService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  slug = input.required<string>();
  refreshTrigger = input(0);

  readonly reviews = signal<ReviewView[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly editReview = output<ReviewView>();
  
  // Pagination
  readonly page = signal(0);
  readonly pageSize = signal(5);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);

  constructor() {
    effect(() => {
      this.slug();
      this.refreshTrigger();
      this.loadReviews();
    });
  }

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(page: number = 0, size: number = 5): void {
    this.loading.set(true);
    this.error.set(null);
    this.page.set(page);
    this.pageSize.set(size);
    
    this.reviewService.list(this.slug(), page, size).subscribe({
      next: (response) => {
        this.reviews.set(response.content);
        this.totalElements.set(response.totalElements);
        this.totalPages.set(response.totalPages);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les avis');
        this.loading.set(false);
      }
    });
  }

  onPageChange(page: number): void {
    this.loadReviews(page, this.pageSize());
  }
  
  onPageSizeChange(size: number): void {
    this.loadReviews(0, size);
  }

  openEditForm(review: ReviewView): void {
    this.editReview.emit(review);
  }

  openMessageModal(recipientEmail: string): void {
    this.router.navigate(['/messages/compose'], {
      queryParams: { to: recipientEmail }
    });
  }

  deleteReview(reviewId: number, event: Event): void {
    event.stopPropagation();
    if (!confirm('Voulez-vous vraiment supprimer cet avis ?')) return;
    
    const slug = this.slug();
    this.reviewService.delete(slug, reviewId).subscribe({
      next: () => {
        this.loadReviews();
      },
      error: () => {
        alert('Erreur lors de la suppression de l\'avis');
      }
    });
  }
}
