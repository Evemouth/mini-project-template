import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PackService, PackDetail } from '../pack.service';
import { CartService } from '../cart.service';
import { PackReviews } from '../pack-reviews/pack-reviews';
import { ReviewForm } from '../review-form/review-form';

@Component({
  selector: 'app-pack-detail',
  imports: [RouterLink, PackReviews, ReviewForm],
  templateUrl: './pack-detail.html'
})
export class PackDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly packs = inject(PackService);
  protected readonly cart = inject(CartService);

  readonly pack = signal<PackDetail | null>(null);
  readonly error = signal<string | null>(null);
  readonly showReviewForm = signal(false);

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
      next: (p) => this.pack.set(p),
      error: () => this.error.set('Pack introuvable')
    });
  }

  addToCart(p: PackDetail): void {
    this.cart.add(p);
  }

  onReviewSubmitted(): void {
    // Recharger le pack pour mettre à jour la liste des avis
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.packs.detail(slug).subscribe({
      next: (p) => {
        this.pack.set(p);
        this.showReviewForm.set(false);
      }
    });
  }
}
