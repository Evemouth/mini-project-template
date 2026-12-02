import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackDetail } from '../pack.service';
import { CartService } from '../cart.service';
import { PackReviews } from '../pack-reviews/pack-reviews';
import { ReviewForm } from '../review-form/review-form';
import { OrderService } from '../order.service';
import { AuthService } from '../auth/auth.service';
import { ReviewService, ReviewView } from '../review.service';

@Component({
  selector: 'app-pack-detail',
  imports: [RouterLink, PackReviews, ReviewForm, TranslateModule],
  templateUrl: './pack-detail.html',
  styles: [`
    .pack-actions .qty-chip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 20px;
      padding: 0 6px;
      margin-inline-start: 6px;
      border-radius: 999px;
      background: #16a34a;
      color: #fff;
      font-size: 0.72rem;
      font-weight: 800;
    }
  `]
})
export class PackDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly packs = inject(PackService);
  protected readonly cart = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly auth = inject(AuthService);
  private readonly reviewService = inject(ReviewService);

  readonly pack = signal<PackDetail | null>(null);
  readonly error = signal<string | null>(null);
  readonly showReviewForm = signal(false);
  readonly hasPurchased = signal(false);
  readonly hasReview = signal(false);
  readonly reviewSubmittedCount = signal(0);
  readonly editingReview = signal<ReviewView | null>(null);

  // Calcul de la note moyenne pour affichage
  readonly averageRating = computed(() => {
    const p = this.pack();
    return p ? Math.round(p.averageRating * 10) / 10 : 0;
  });

  // Note arrondie à l'entier pour les étoiles
  readonly roundedRating = computed(() => {
    const p = this.pack();
    return p ? Math.round(p.averageRating) : 0;
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.packs.detail(slug).subscribe({
      next: (p) => {
        this.pack.set(p);
        this.checkIfPurchased(p.slug);
        this.checkIfHasReview(p.slug);
      },
      error: () => this.error.set('pack_detail.not_found')
    });
  }

  private checkIfPurchased(slug: string): void {
    this.orders.hasPurchased(slug).subscribe({
      next: (purchased) => this.hasPurchased.set(purchased),
      error: () => this.hasPurchased.set(false)
    });
  }

  private checkIfHasReview(slug: string): void {
    const userEmail = this.auth.email();
    if (!userEmail) {
      this.hasReview.set(false);
      return;
    }
    this.reviewService.listAll(slug).subscribe({
      next: (reviews: any[]) => {
        this.hasReview.set(reviews.some((r: any) => r.userEmail === userEmail));
      },
      error: () => this.hasReview.set(false)
    });
  }

  refreshPurchaseStatus(): void {
    const slug = this.pack()?.slug;
    if (slug) {
      this.checkIfPurchased(slug);
      this.checkIfHasReview(slug);
    }
  }

  addToCart(p: PackDetail): void {
    this.cart.add(p);
  }

  openEditForm(review: ReviewView): void {
    this.editingReview.set(review);
    this.showReviewForm.set(true);
  }

  onReviewSubmitted(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.packs.detail(slug).subscribe({
      next: (p) => {
        this.pack.set(p);
        this.showReviewForm.set(false);
        this.editingReview.set(null);
        this.checkIfPurchased(p.slug);
        this.checkIfHasReview(p.slug);
        this.reviewSubmittedCount.update(v => v + 1);
      }
    });
  }
}
