import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReviewService } from '../review.service';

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
  submitted = output<void>();

  form: FormGroup;
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    this.form = this.fb.group({
      rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
      comment: ['', [Validators.maxLength(500)]]
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      console.log('❌ Formulaire invalide:', this.form.errors);
      return;
    }

    this.busy.set(true);
    this.error.set(null);

    const { rating, comment } = this.form.value;
    console.log('📤 Envoi avis:', { slug: this.slug(), rating, comment });
    this.reviewService.create(this.slug(), rating, comment || '').subscribe({
      next: (response) => {
        console.log('✅ Avis créé:', response);
        this.busy.set(false);
        this.submitted.emit();
      },
      error: (err) => {
        console.error('❌ Erreur:', err);
        this.error.set(err.error || err.message || 'Erreur lors de l\'envoi de l\'avis');
        this.busy.set(false);
      }
    });
  }
}
