import { Component, inject, input, output, signal, effect } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReviewService } from '../review.service';
import { OrderService } from '../order.service';

@Component({
  selector: 'app-review-form',
  imports: [ReactiveFormsModule],
  templateUrl: './review-form.html',
  standalone: true
})
export class ReviewForm {
  private readonly fb = inject(FormBuilder);
  private readonly reviewService = inject(ReviewService);
  private readonly orderService = inject(OrderService);

  slug = input.required<string>();
  submitted = output<void>();

  form: FormGroup;
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly canReview = signal(false);

  constructor() {
    this.form = this.fb.group({
      rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', [Validators.maxLength(500)]]
    });
  }

  checkPurchase(): void {
    this.orderService.hasPurchased(this.slug()).subscribe({
      next: (hasPurchased) => this.canReview.set(hasPurchased),
      error: () => this.canReview.set(false)
    });
  }

  onSubmit(): void {
    if (this.form.invalid || !this.canReview()) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);

    const { rating, comment } = this.form.value;
    this.reviewService.create(this.slug(), rating, comment || '').subscribe({
      next: () => {
        this.busy.set(false);
        this.canReview.set(false);
        this.submitted.emit();
      },
      error: (err) => {
        this.error.set(err.error || 'Erreur lors de l\'envoi de l\'avis');
        this.busy.set(false);
      }
    });
  }
}
