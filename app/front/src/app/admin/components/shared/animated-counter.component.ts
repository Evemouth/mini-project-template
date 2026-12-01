import { Component, input, signal, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Composant AnimatedCounter
 * 
 * Affiche un nombre qui monte de 0 à sa valeur avec animation.
 * Utilisé pour les statistiques du dashboard.
 * 
 * Options :
 * - value: valeur finale à afficher
 * - duration: durée de l'animation en ms (par défaut 1000)
 * - prefix: préfixe (ex: '$', '€')
 * - suffix: suffixe (ex: '€', '%')
 * - decimals: nombre de décimales (par défaut 0)
 * - size: taille ('sm' | 'md' | 'lg' | 'xl')
 * - color: couleur ('primary' | 'success' | 'warning' | 'danger')
 * 
 * Animation : compte de 0 à la valeur avec easing
 */
@Component({
  selector: 'app-animated-counter',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="animated-counter" [class]="size() + ' animated-counter-' + color()">
      {{ prefix() }}{{ displayValue() }}{{ suffix() }}
    </span>
  `,
  styles: [`
    .animated-counter {
      font-weight: var(--font-weight-bold);
      font-variant-numeric: tabular-nums;
      transition: transform 0.3s ease;
    }
    
    .animated-counter:hover {
      transform: scale(1.05);
    }
    
    .animated-counter-sm {
      font-size: var(--font-size-base);
    }
    
    .animated-counter-md {
      font-size: var(--font-size-lg);
    }
    
    .animated-counter-lg {
      font-size: var(--font-size-xl);
    }
    
    .animated-counter-xl {
      font-size: var(--font-size-3xl);
    }
    
    .animated-counter-primary {
      color: var(--text-primary);
    }
    
    .animated-counter-success {
      color: var(--success);
    }
    
    .animated-counter-warning {
      color: var(--warning);
    }
    
    .animated-counter-danger {
      color: var(--danger);
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .animated-counter-xl {
        font-size: var(--font-size-2xl);
      }
      
      .animated-counter-lg {
        font-size: var(--font-size-xl);
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .animated-counter:hover {
        transform: none;
      }
    }
  `],
  host: {
    'class': 'inline-block',
  }
})
export class AnimatedCounterComponent implements OnInit, OnChanges {
  value = input<number>(0);
  duration = input<number>(1000);
  prefix = input<string>('');
  suffix = input<string>('');
  decimals = input<number>(0);
  size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  color = input<'primary' | 'success' | 'warning' | 'danger'>('primary');
  
  displayValue = signal<string>('0');
  private animationFrameId: number | null = null;
  private startTime: number | null = null;
  private startValue = 0;
  private endValue = 0;
  
  ngOnInit(): void {
    this.startAnimation();
  }
  
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) {
      this.startAnimation();
    }
  }
  
  private startAnimation(): void {
    // Annuler l'animation en cours
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    // prefers-reduced-motion : pas d'animation, valeur finale directement
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.displayValue.set(this.formatValue(this.value()));
      this.animationFrameId = null;
      return;
    }

    this.startTime = null;
    this.startValue = 0;
    this.endValue = this.value();
    this.displayValue.set('0');
    
    const animate = (timestamp: number) => {
      if (!this.startTime) {
        this.startTime = timestamp;
      }
      
      const elapsed = timestamp - this.startTime!;
      const progress = Math.min(elapsed / this.duration(), 1);
      
      // Easing function: ease-out-cubic
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      
      const currentValue = this.startValue + (this.endValue - this.startValue) * easedProgress;
      this.displayValue.set(this.formatValue(currentValue));
      
      if (progress < 1) {
        this.animationFrameId = requestAnimationFrame(animate);
      } else {
        this.displayValue.set(this.formatValue(this.endValue));
        this.animationFrameId = null;
      }
    };
    
    this.animationFrameId = requestAnimationFrame(animate);
  }
  
  private formatValue(value: number): string {
    const multiplier = Math.pow(10, this.decimals());
    const rounded = Math.round(value * multiplier) / multiplier;
    
    if (this.decimals() > 0) {
      return rounded.toFixed(this.decimals());
    }
    
    return Math.round(rounded).toLocaleString();
  }
}
