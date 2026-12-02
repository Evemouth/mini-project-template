import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PackService, PackDetail } from '../pack.service';
import { CartService, MAX_QTY } from '../cart.service';
import { FavoritesService } from '../favorites.service';
import { PackReviews } from '../pack-reviews/pack-reviews';
import { ReviewForm } from '../review-form/review-form';
import { OrderService } from '../order.service';
import { AuthService } from '../auth/auth.service';
import { ReviewService, ReviewView } from '../review.service';
import { TranslationService } from '../translation.service';
import { FormatDatePipe } from '../shared/pipes/format-date.pipe';
import { StarRatingComponent } from '../admin/components/shared/star-rating.component';

@Component({
  selector: 'app-pack-detail',
  imports: [RouterLink, PackReviews, ReviewForm, TranslateModule, FormatDatePipe, StarRatingComponent],
  templateUrl: './pack-detail.html',
  styleUrl: './pack-detail.css'
})
export class PackDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly packs = inject(PackService);
  protected readonly cart = inject(CartService);
  protected readonly favs = inject(FavoritesService);
  private readonly orders = inject(OrderService);
  private readonly auth = inject(AuthService);
  private readonly reviewService = inject(ReviewService);
  private readonly translation = inject(TranslationService);

  readonly maxQty = MAX_QTY;
  readonly pack = signal<PackDetail | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(true);
  readonly showReviewForm = signal(false);
  readonly hasPurchased = signal(false);
  readonly hasReview = signal(false);
  readonly reviewSubmittedCount = signal(0);
  readonly editingReview = signal<ReviewView | null>(null);
  /** tous les avis (pour les barres de répartition) */
  readonly allReviews = signal<ReviewView[]>([]);

  readonly averageRating = computed(() => {
    const p = this.pack();
    return p ? Math.round(p.averageRating * 10) / 10 : 0;
  });

  /** répartition 5★ → 1★ calculée sur tous les avis */
  readonly distribution = computed(() => {
    const all = this.allReviews();
    const counts = [0, 0, 0, 0, 0, 0]; // index = étoiles
    for (const r of all) counts[Math.min(5, Math.max(1, r.rating))]++;
    const total = all.length || 1;
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: Math.round((counts[star] / total) * 100)
    }));
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.packs.detail(slug).subscribe({
      next: (p) => {
        this.pack.set(p);
        this.loading.set(false);
        this.checkIfPurchased(p.slug);
        this.checkIfHasReview(p.slug);
        this.reviewService.listAll(p.slug).subscribe({
          next: (all) => this.allReviews.set(all),
          error: () => {}
        });
      },
      error: () => {
        this.error.set('pack_detail.not_found');
        this.loading.set(false);
      }
    });
  }

  private checkIfPurchased(slug: string): void {
    this.orders.hasPurchased(slug).subscribe({
      next: (purchased) => this.hasPurchased.set(purchased),
      error: () => this.hasPurchased.set(false)
    });
  }

  private checkIfHasReview(slug: string): void {
    const me = this.auth.email()?.split('@')[0];
    if (!me) {
      this.hasReview.set(false);
      return;
    }
    this.reviewService.listAll(slug).subscribe({
      next: (reviews) => {
        this.hasReview.set(reviews.some((r) => (r.authorName || r.userEmail?.split('@')[0]) === me));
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

  incQty(slug: string): void {
    this.cart.setQuantity(slug, this.cart.quantityOf(slug) + 1);
  }

  decQty(slug: string): void {
    this.cart.setQuantity(slug, this.cart.quantityOf(slug) - 1);
  }

  toggleFav(slug: string): void {
    this.favs.toggle(slug);
  }

  contactTeam(): void {
    this.router.navigate(['/messages']);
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
        this.reviewService.listAll(p.slug).subscribe({
          next: (all) => this.allReviews.set(all),
          error: () => {}
        });
      }
    });
  }

  formatPrice(prix: number): string {
    const lang = this.translation.getCurrentLanguage();
    if (lang === 'en') return `€${prix.toFixed(2)}`;
    return `${prix.toFixed(2).replace('.', ',')} €`;
  }

  /** même dégradé que la carte du catalogue (hash du 1er tag) */
  coverGradient(p: PackDetail): string {
    const t = p.tags?.[0] || p.slug;
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return `linear-gradient(135deg, hsl(${h}, 70%, 55%), hsl(${(h + 40) % 360}, 75%, 45%))`;
  }

  tagStyle(t: string): { background: string; color: string } {
    let hash = 0;
    for (let i = 0; i < t.length; i++) hash = (hash * 31 + t.charCodeAt(i)) >>> 0;
    const h = hash % 360;
    return { background: `hsl(${h}, 70%, 92%)`, color: `hsl(${h}, 65%, 32%)` };
  }
}
