import { Component, OnInit, inject, input, signal, effect } from '@angular/core';
import { ReviewService, ReviewView } from '../review.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-pack-reviews',
  imports: [DatePipe],
  templateUrl: './pack-reviews.html',
  standalone: true
})
export class PackReviews implements OnInit {
  private readonly reviewService = inject(ReviewService);

  slug = input.required<string>();
  refreshTrigger = input(0);

  readonly reviews = signal<ReviewView[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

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

  loadReviews(): void {
    this.loading.set(true);
    this.error.set(null);
    this.reviewService.list(this.slug()).subscribe({
      next: (reviews) => {
        this.reviews.set(reviews);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les avis');
        this.loading.set(false);
      }
    });
  }
}
