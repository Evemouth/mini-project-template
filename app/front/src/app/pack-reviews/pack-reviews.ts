import { Component, OnInit, inject, input, signal, effect, output } from '@angular/core';
import { ReviewService, ReviewView, LikeStatus } from '../review.service';
import { DatePipe } from '@angular/common';
import { AuthService } from '../auth/auth.service';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ReviewComment } from '../review-comment/review-comment';
import { ReviewCommentService } from '../review-comment.service';
import { StarRatingComponent } from '../admin/components/shared/star-rating.component';
import { FormatDatePipe } from '../shared/pipes/format-date.pipe';

/** ReviewView public + champs optionnels (adminReply) si fournis par l'API */
interface ReviewDisplay extends ReviewView {
  adminReply?: string | null;
  adminReplyAt?: string | null;
}

@Component({
  selector: 'app-pack-reviews',
  imports: [DatePipe, RouterLink, ReviewComment, TranslateModule, StarRatingComponent, FormatDatePipe],
  templateUrl: './pack-reviews.html',
  styleUrl: './pack-reviews.css',
  standalone: true
})
export class PackReviews implements OnInit {
  private readonly reviewService = inject(ReviewService);
  private readonly commentService = inject(ReviewCommentService);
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

  /** avis dont la zone de réponse est ouverte (une seule à la fois) */
  readonly openReplyId = signal<number | null>(null);
  /** cœur animé au clic */
  readonly likedPulse = signal<number | null>(null);

  /** nombre de réponses par avis (pour le libellé « Répondre (N) ») */
  readonly replyCounts = signal<Map<number, number>>(new Map());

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
        this.loadReplyCounts(response.content);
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
        this.likedPulse.set(reviewId);
        setTimeout(() => this.likedPulse.set(null), 400);
      },
      error: () => {
        alert('pack_reviews.like_error');
      }
    });
  }

  toggleReply(reviewId: number): void {
    this.openReplyId.update((cur) => (cur === reviewId ? null : reviewId));
  }

  private loadReplyCounts(reviews: ReviewView[]): void {
    const slug = this.slug();
    const counts = new Map<number, number>(this.replyCounts());
    for (const r of reviews) {
      this.commentService.list(slug, r.id).subscribe({
        next: (cs) => {
          counts.set(r.id, cs.length);
          this.replyCounts.set(new Map(counts));
        },
        error: () => {}
      });
    }
  }

  replyCount(reviewId: number): number {
    return this.replyCounts().get(reviewId) ?? 0;
  }

  /** nom affiché fourni par l'API (authorName) ; fallback avant-@ si absent */
  displayName(r: ReviewView): string {
    return r.authorName || (r.userEmail?.split('@')[0] ?? '?');
  }

  avatarInitial(r: ReviewView): string {
    return (this.displayName(r).charAt(0) || '?').toUpperCase();
  }

  avatarColor(r: ReviewView): string {
    const name = this.displayName(r);
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return `hsl(${hash % 360}, 65%, 45%)`;
  }

  /** vrai si l'avis est le sien (comparaison sur le nom affiché, jamais sur l'email) */
  isMine(r: ReviewView): boolean {
    const me = this.auth.email()?.split('@')[0];
    return !!me && this.displayName(r) === me;
  }

  adminReplyOf(review: ReviewView): ReviewDisplay {
    return review as ReviewDisplay;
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

  /** ouvre la conversation avec l'auteur de l'avis (identifiant public) */
  openConversation(authorId: number): void {
    this.router.navigate(['/messages', authorId]);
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
