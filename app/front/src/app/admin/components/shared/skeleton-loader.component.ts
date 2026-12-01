import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Composant SkeletonLoader
 * 
 * Affiche un placeholder animé (shimmer) pour le chargement.
 * Utilisé à la place des spinners pour une meilleure UX.
 * 
 * Options :
 * - type: 'text' | 'card' | 'avatar' | 'table' | 'custom'
 * - width: largeur (par défaut 100%)
 * - height: hauteur (par défaut selon le type)
 * - lines: nombre de lignes pour le type 'text'
 * - count: nombre d'éléments à afficher
 */
@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="skeleton-container" [class]="type()" [style.--skeleton-width]="width()" [style.--skeleton-height]="height()">
      @for (i of getArray(count()); track i) {
        <div class="skeleton-item">
          @if (type() === 'text') {
            @for (j of getArray(lines()); track j) {
              <div class="skeleton-line" [style.--line-width]="lineWidths[j % lineWidths.length]"></div>
            }
          } @else if (type() === 'card') {
            <div class="skeleton-card">
              <div class="skeleton-header"></div>
              <div class="skeleton-body">
                @for (j of getArray(3); track j) {
                  <div class="skeleton-line"></div>
                }
              </div>
            </div>
          } @else if (type() === 'avatar') {
            <div class="skeleton-avatar"></div>
          } @else if (type() === 'table') {
            <div class="skeleton-table">
              <div class="skeleton-table-row skeleton-table-header"></div>
              @for (j of getArray(5); track j) {
                <div class="skeleton-table-row"></div>
              }
            </div>
          } @else {
            <div class="skeleton-block"></div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .skeleton-container {
      display: flex;
      gap: var(--space-md);
      flex-wrap: wrap;
      width: var(--skeleton-width, 100%);
    }
    
    .skeleton-item {
      flex-shrink: 0;
    }
    
    .skeleton-block,
    .skeleton-line,
    .skeleton-header,
    .skeleton-avatar,
    .skeleton-table-row {
      background: linear-gradient(
        90deg,
        var(--bg-tertiary) 25%,
        var(--border-light) 50%,
        var(--bg-tertiary) 75%
      );
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
      border-radius: var(--radius);
    }
    
    @keyframes shimmer {
      0% {
        background-position: 200% 0;
      }
      100% {
        background-position: -200% 0;
      }
    }
    
    /* Text */
    .skeleton-container.text .skeleton-line {
      height: var(--font-size-base);
      margin-bottom: var(--space-xs);
    }
    
    .skeleton-container.text .skeleton-line:last-child {
      width: 70%;
    }
    
    /* Card */
    .skeleton-card {
      display: flex;
      flex-direction: column;
      width: var(--skeleton-width, 300px);
      height: var(--skeleton-height, 200px);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }
    
    .skeleton-header {
      height: 40%;
      width: 100%;
    }
    
    .skeleton-body {
      flex: 1;
      padding: var(--space-md);
      display: flex;
      flex-direction: column;
      gap: var(--space-sm);
    }
    
    .skeleton-body .skeleton-line {
      height: var(--font-size-sm);
    }
    
    .skeleton-body .skeleton-line:last-child {
      width: 60%;
    }
    
    /* Avatar */
    .skeleton-avatar {
      width: var(--skeleton-width, 48px);
      height: var(--skeleton-height, 48px);
      border-radius: var(--radius-full);
    }
    
    /* Table */
    .skeleton-table {
      width: var(--skeleton-width, 100%);
      display: flex;
      flex-direction: column;
      gap: var(--space-xs);
    }
    
    .skeleton-table-row {
      height: var(--skeleton-height, 40px);
      width: 100%;
    }
    
    .skeleton-table-header {
      height: 48px;
      border-radius: var(--radius) var(--radius) 0 0;
    }
    
    /* Responsive */
    @media (prefers-reduced-motion: reduce) {
      .skeleton-block,
      .skeleton-line,
      .skeleton-header,
      .skeleton-avatar,
      .skeleton-table-row {
        animation: none;
        background: var(--bg-tertiary);
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class SkeletonLoaderComponent {
  type = input<'text' | 'card' | 'avatar' | 'table' | 'custom'>('text');
  width = input<string>('100%');
  height = input<string>('');
  lines = input<number>(3);
  count = input<number>(1);
  
  lineWidths = ['100%', '90%', '80%', '70%', '60%'];
  
  getArray(n: number): number[] {
    return Array(n).fill(0).map((_, i) => i);
  }
}
