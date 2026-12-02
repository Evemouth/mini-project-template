import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ReviewService, ReviewView } from '../review.service';

@Component({
  selector: 'app-review-form',
  imports: [ReactiveFormsModule, TranslateModule],
  templateUrl: './review-form.html',
  styleUrl: './review-form.css',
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
          this.error.set(this.getErrorMessage(err));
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
          this.error.set(this.getErrorMessage(err));
          this.busy.set(false);
        }
      });
    }
  }

  private getErrorMessage(err: any): string {
    // Si c'est un objet avec un champ 'error'
    if (typeof err.error === 'object' && err.error !== null) {
      if (err.error.error) return err.error.error;
      if (err.error.message) return err.error.message;
    }
    // Si c'est une string
    if (typeof err.error === 'string') return err.error;
    if (typeof err.message === 'string') return err.message;
    
    // Messages par défaut selon le status
    if (err.status === 409) {
      return 'review_form.already_reviewed';
    }
    if (err.status === 403) {
      return 'review_form.buy_required';
    }
    return 'review_form.generic_error';
  }
}
