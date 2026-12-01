import { Component, input, output, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Types de toast pour les notifications.
 */
export type ToastType = 'success' | 'error' | 'warning' | 'info';

/**
 * Position du toast.
 */
export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

/**
 * Composant Toast (notification animée)
 * 
 * Affiche une notification qui apparaît depuis le coin droit de l'écran.
 * 
 * Options :
 * - message: message de la notification (ou clé de traduction)
 * - type: 'success' | 'warning' | 'danger' | 'info'
 * - title: titre optionnel
 * - duration: durée avant fermeture automatique (0 = pas de fermeture auto)
 * - position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
 * 
 * Événements :
 * - closed: émis quand le toast est fermé
 */
@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <div 
      class="toast-container"
      [class]="position()"
      [class.open]="show()"
      (mouseenter)="pauseTimer()"
      (mouseleave)="resumeTimer()"
    >
      <div class="toast" [class]="type()">
        @if (title()) {
          <div class="toast-title">{{ title() | translate }}</div>
        }
        <div class="toast-message">{{ message() | translate }}</div>
        <button class="toast-close" (click)="close()" [attr.aria-label]="'toast.close' | translate">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed;
      z-index: var(--z-tooltip);
      pointer-events: none;
      opacity: 0;
      transition: opacity var(--transition);
    }
    
    .toast-container.open {
      opacity: 1;
      pointer-events: auto;
    }
    
    .toast-container.top-right {
      top: var(--space-lg);
      right: var(--space-lg);
    }
    
    .toast-container.top-left {
      top: var(--space-lg);
      left: var(--space-lg);
    }
    
    .toast-container.bottom-right {
      bottom: var(--space-lg);
      right: var(--space-lg);
    }
    
    .toast-container.bottom-left {
      bottom: var(--space-lg);
      left: var(--space-lg);
    }
    
    .toast {
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow-lg);
      border-left: 4px solid;
      display: flex;
      align-items: flex-start;
      gap: var(--space-sm);
      padding: var(--space-md);
      max-width: 400px;
      animation: slideIn 0.3s ease-out;
    }
    
    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateX(100%);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    
    .toast-container.top-left .toast,
    .toast-container.bottom-left .toast {
      animation-name: slideInLeft;
    }
    
    @keyframes slideInLeft {
      from {
        opacity: 0;
        transform: translateX(-100%);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    
    .toast.success {
      border-left-color: var(--success);
    }
    
    .toast.warning {
      border-left-color: var(--warning);
    }
    
    .toast.danger {
      border-left-color: var(--danger);
    }
    
    .toast.info {
      border-left-color: var(--info);
    }
    
    .toast-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-xs) 0;
      flex: 1;
    }
    
    .toast-message {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      line-height: 1.5;
      flex: 1;
    }
    
    .toast-close {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: none;
      border-radius: var(--radius);
      background: transparent;
      color: var(--text-tertiary);
      cursor: pointer;
      flex-shrink: 0;
      transition: all var(--transition);
    }
    
    .toast-close:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .toast-close svg {
      width: 16px;
      height: 16px;
      stroke: currentColor;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .toast {
        max-width: calc(100vw - var(--space-lg) * 2);
        flex-direction: column;
        align-items: flex-start;
      }
      
      .toast-container.top-right,
      .toast-container.bottom-right {
        right: var(--space-md);
      }
      
      .toast-container.top-left,
      .toast-container.bottom-left {
        left: var(--space-md);
      }
      
      .toast-container.top-right,
      .toast-container.top-left {
        top: var(--space-md);
      }
      
      .toast-container.bottom-right,
      .toast-container.bottom-left {
        bottom: var(--space-md);
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .toast {
        animation: none;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class ToastComponent implements OnInit, OnDestroy {
  message = input<string>('');
  title = input<string>('');
  type = input<'success' | 'warning' | 'danger' | 'info'>('info');
  duration = input<number>(5000);
  position = input<'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'>('top-right');
  
  closed = output<void>();
  
  show = signal(false);
  private timeoutId: number | null = null;
  private remainingTime = 0;
  private startTime: number | null = null;
  
  ngOnInit(): void {
    this.show.set(true);
    this.startTimer();
  }
  
  ngOnDestroy(): void {
    this.clearTimer();
  }
  
  close(): void {
    this.clearTimer();
    this.show.set(false);
    // Attendre la fin de l'animation avant d'émettre closed
    setTimeout(() => this.closed.emit(), 300);
  }
  
  private startTimer(): void {
    if (this.duration() <= 0) return;
    
    this.clearTimer();
    this.remainingTime = this.duration();
    this.startTime = Date.now();
    
    this.timeoutId = window.setTimeout(() => {
      this.close();
    }, this.remainingTime);
  }
  
  private clearTimer(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
      // Calculer le temps restant
      if (this.startTime) {
        const elapsed = Date.now() - this.startTime;
        this.remainingTime = Math.max(0, this.remainingTime - elapsed);
      }
    }
  }
  
  pauseTimer(): void {
    this.clearTimer();
  }
  
  resumeTimer(): void {
    this.startTimer();
  }
}
