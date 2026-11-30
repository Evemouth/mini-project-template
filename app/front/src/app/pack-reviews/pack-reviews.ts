import { Component, OnInit, inject, input, signal, effect, output } from '@angular/core';
import { ReviewService, ReviewView, LikeStatus } from '../review.service';
import { DatePipe } from '@angular/common';
import { AuthService } from '../auth/auth.service';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ReviewComment } from '../review-comment/review-comment';

@Component({
  selector: 'app-pack-reviews',
  imports: [DatePipe, ReviewComment, TranslateModule],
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
  
  // Like status pour chaque avis
  readonly likeStatus = signal<Map<number, LikeStatus>>(new Map());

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
        
        // Charger le statut de like pour chaque avis si connecté
        if (this.auth.isLoggedIn()) {
          this.loadLikeStatuses(response.content);
        }
      },
      error: () => {
        this.error.set('pack_reviews.load_error');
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

  loadLikeStatuses(reviews: ReviewView[]): void {
    const slug = this.slug();
    const statuses = new Map<number, LikeStatus>(this.likeStatus());
    
    // Pour chaque avis, charger le statut de like
    reviews.forEach(review => {
      this.reviewService.getLikeStatus(slug, review.id).subscribe({
        next: (status) => {
          statuses.set(review.id, status);
          this.likeStatus.set(new Map(statuses));
        }
      });
    });
  }

  toggleLike(reviewId: number, event: Event): void {
    event.stopPropagation();
    if (!this.auth.isLoggedIn()) {
      alert('pack_reviews.login_required');
      return;
    }
    
    const slug = this.slug();
    this.reviewService.toggleLike(slug, reviewId).subscribe({
      next: (status) => {
        const statuses = new Map<number, LikeStatus>(this.likeStatus());
        statuses.set(reviewId, status);
        this.likeStatus.set(new Map(statuses));
      },
      error: () => {
        alert('pack_reviews.like_error');
      }
    });
  }

  getLikeCount(reviewId: number): number {
    const status = this.likeStatus().get(reviewId);
    return status ? status.likeCount : 0;
  }

  isLikedByCurrentUser(reviewId: number): boolean {
    const status = this.likeStatus().get(reviewId);
    return status ? status.likedByCurrentUser : false;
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
    if (!confirm('pack_reviews.confirm_delete')) return;
    
    const slug = this.slug();
    this.reviewService.delete(slug, reviewId).subscribe({
      next: () => {
        this.loadReviews();
      },
      error: () => {
        alert('pack_reviews.delete_error');
      }
    });
  }
}
