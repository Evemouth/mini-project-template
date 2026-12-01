import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Composant EmptyState
 * 
 * Affiche un état vide avec illustration, titre et message.
 * Utilisé quand une liste est vide ou qu'il n'y a pas de données.
 * 
 * Options :
 * - illustration: 'orders' | 'packs' | 'users' | 'reviews' | 'search' | 'default'
 * - title: clé de traduction pour le titre
 * - message: clé de traduction pour le message
 * - actionText: texte du bouton d'action (optionnel)
 * - action: callback pour le bouton d'action (optionnel)
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <div class="empty-state">
      <div class="empty-state-illustration" [class]="illustration()">
        @if (illustration() === 'orders') {
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="15" y="25" width="20" height="15" rx="2"/>
            <rect x="40" y="25" width="20" height="15" rx="2"/>
            <rect x="65" y="25" width="20" height="15" rx="2"/>
            <path d="M25 40h40"/>
            <path d="M35 40v20"/>
            <path d="M65 40v20"/>
            <path d="M25 60l5-5h50l5 5z"/>
          </svg>
        } @else if (illustration() === 'packs') {
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M20 30L35 20L50 30L65 20L80 30V55L65 65L50 55L35 65L20 55V30Z"/>
            <path d="M20 30L80 30M20 55L80 55M35 20L65 20M35 65L65 65"/>
            <path d="M30 40h40M30 45h40M30 50h40"/>
          </svg>
        } @else if (illustration() === 'users') {
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="30" cy="35" r="12"/>
            <path d="M42 35c0-11-9-20-20-20"/>
            <circle cx="70" cy="35" r="12"/>
            <path d="M82 35c0-11-9-20-20-20"/>
            <circle cx="50" cy="65" r="15"/>
            <path d="M35 78c0 4 3 8 7 8h8c4 0 7-4 7-8"/>
          </svg>
        } @else if (illustration() === 'reviews') {
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M50 10l8 28-26 4 20 26-20-4-26 26 18-28 28-18-20-26z"/>
            <text x="50" y="75" text-anchor="middle" font-size="12" fill="currentColor">★</text>
          </svg>
        } @else if (illustration() === 'search') {
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="40" cy="40" r="20"/>
            <path d="M60 60L80 80"/>
            <path d="M30 30L15 15"/>
            <path d="M70 30L55 15"/>
          </svg>
        } @else {
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="20" y="20" width="60" height="40" rx="4"/>
            <path d="M30 30h40M30 40h40M30 50h40"/>
          </svg>
        }
      </div>
      
      <div class="empty-state-content">
        <h3 class="empty-state-title">{{ title() | translate }}</h3>
        <p class="empty-state-message">{{ message() | translate }}</p>
        
        @if (actionText() && action()) {
          <button class="btn btn-primary" (click)="action()!">{{ actionText() | translate }}</button>
        }
      </div>
    </div>
  `,
  styles: [`
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-2xl);
      text-align: center;
      color: var(--text-secondary);
    }
    
    .empty-state-illustration {
      width: 120px;
      height: 120px;
      margin-bottom: var(--space-lg);
      opacity: 0.5;
      animation: float 3s ease-in-out infinite;
    }
    
    .empty-state-illustration svg {
      width: 100%;
      height: 100%;
      stroke: var(--text-tertiary);
    }
    
    @keyframes float {
      0%, 100% {
        transform: translateY(0);
      }
      50% {
        transform: translateY(-10px);
      }
    }
    
    .empty-state-content {
      max-width: 400px;
    }
    
    .empty-state-title {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-sm) 0;
    }
    
    .empty-state-message {
      font-size: var(--font-size-base);
      color: var(--text-secondary);
      margin: 0 0 var(--space-lg) 0;
      line-height: 1.6;
    }
    
    .empty-state button {
      min-width: 150px;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .empty-state {
        padding: var(--space-lg);
      }
      
      .empty-state-illustration {
        width: 80px;
        height: 80px;
      }
      
      .empty-state-title {
        font-size: var(--font-size-lg);
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .empty-state-illustration {
        animation: none;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class EmptyStateComponent {
  illustration = input<'orders' | 'packs' | 'users' | 'reviews' | 'search' | 'default'>('default');
  title = input<string>('empty.title');
  message = input<string>('empty.message');
  actionText = input<string>('');
  action = input<() => void>(() => {});
}
