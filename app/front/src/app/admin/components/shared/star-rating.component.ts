import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/**
 * Composant StarRating
 * 
 * Affiche et permet de noter avec des étoiles (1-5).
 * 
 * Options :
 * - value: note actuelle (0-5)
 * - maxStars: nombre maximum d'étoiles (par défaut 5)
 * - size: taille ('sm' | 'md' | 'lg')
 * - editable: permet de cliquer pour changer la note
 * - color: couleur des étoiles ('accent' | 'warning' | 'success')
 * 
 * Événements :
 * - ratingChange: émis quand la note change
 */
@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="star-rating" [class]="size() + ' star-rating-' + color()">
      @for (star of stars(); track star) {
        <button 
          type="button"
          class="star"
          [class.filled]="star <= value()"
          [class.partial]="isPartial(star)"
          [attr.aria-label]="star + ' star'"
          (click)="editable() ? setRating(star) : null"
          (keydown)="handleKeydown($event, star)"
          [tabindex]="editable() ? 0 : -1"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
        </button>
      }
    </div>
  `,
  styles: [`
    .star-rating {
      display: inline-flex;
      align-items: center;
      gap: var(--space-xs);
      color: var(--text-tertiary);
      transition: color var(--transition);
    }
    
    .star-rating-sm .star {
      width: 16px;
      height: 16px;
    }
    
    .star-rating-md .star {
      width: 20px;
      height: 20px;
    }
    
    .star-rating-lg .star {
      width: 28px;
      height: 28px;
    }
    
    .star {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      color: inherit;
      transition: all var(--transition);
    }
    
    .star svg {
      width: 100%;
      height: 100%;
      stroke: currentColor;
    }
    
    .star.filled {
      color: var(--accent-500);
    }
    
    .star.filled svg {
      fill: currentColor;
    }
    
    .star.partial {
      color: var(--accent-500);
      position: relative;
    }
    
    .star.partial::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      height: 100%;
      width: calc((1 - (value() % 1)) * 100%);
      background: var(--surface);
      mask: url("data:image/svg+xml,%3Csvg viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' fill='black'/%3E%3C/svg%3E");
      -webkit-mask: url("data:image/svg+xml,%3Csvg viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' fill='black'/%3E%3C/svg%3E");
    }
    
    .star-rating-accent .star.filled {
      color: var(--accent-500);
    }
    
    .star-rating-warning .star.filled {
      color: var(--warning);
    }
    
    .star-rating-success .star.filled {
      color: var(--success);
    }
    
    .star:focus {
      outline: none;
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.3);
    }
    
    .star:hover {
      transform: scale(1.2);
    }
    
    .star:active {
      transform: scale(1.1);
    }
    
    /* Responsive */
    @media (prefers-reduced-motion: reduce) {
      .star:hover {
        transform: none;
      }
      
      .star:active {
        transform: none;
      }
    }
  `],
  host: {
    'class': 'inline-block',
    '[attr.aria-label]': '"Rating: " + value() + " out of " + maxStars()'
  }
})
export class StarRatingComponent {
  value = input<number>(0);
  maxStars = input<number>(5);
  size = input<'sm' | 'md' | 'lg'>('md');
  editable = input<boolean>(false);
  color = input<'accent' | 'warning' | 'success'>('accent');
  
  ratingChange = output<number>();
  
  stars = () => Array(this.maxStars()).fill(0).map((_, i) => i + 1);
  
  isPartial(star: number): boolean {
    return star === Math.ceil(this.value()) && this.value() % 1 !== 0;
  }
  
  setRating(star: number): void {
    if (this.editable()) {
      this.ratingChange.emit(star);
    }
  }
  
  handleKeydown(event: KeyboardEvent, star: number): void {
    if (!this.editable()) return;
    
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.setRating(star);
    }
  }
}
