import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReviewService, ReviewView } from '../review.service';

@Component({
  selector: 'app-review-form',
  imports: [ReactiveFormsModule],
  templateUrl: './review-form.html',
  standalone: true
})
export class ReviewForm {
  private readonly fb = inject(FormBuilder);
  private readonly reviewService = inject(ReviewService);

  slug = input.required<string>();
  review = input<ReviewView | null>(null);
  submitted = output<void>();

  form: FormGroup;
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    const currentReview = this.review();
    this.form = this.fb.group({
      rating: [currentReview?.rating || 5, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: [currentReview?.comment || '', [Validators.maxLength(500)]]
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      return;
    }

    this.busy.set(true);
    this.error.set(null);

    const { rating, comment } = this.form.value;
    const currentReview = this.review();

    if (currentReview) {
      // Mode édition
      this.reviewService.update(this.slug(), currentReview.id, rating, comment || '').subscribe({
        next: (response) => {
          this.busy.set(false);
          this.submitted.emit();
        },
        error: (err) => {
          this.error.set(err.error || err.message || 'Erreur lors de la modification');
          this.busy.set(false);
        }
      });
    } else {
      // Mode création
      this.reviewService.create(this.slug(), rating, comment || '').subscribe({
        next: (response) => {
          this.busy.set(false);
          this.submitted.emit();
        },
        error: (err) => {
          this.error.set(err.error || err.message || 'Erreur lors de l\'envoi de l\'avis');
          this.busy.set(false);
        }
      });
    }
  }
}
