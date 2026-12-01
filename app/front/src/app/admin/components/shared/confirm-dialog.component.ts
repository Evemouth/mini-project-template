import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Composant ConfirmDialog
 * 
 * Dialogue de confirmation avec boutons Oui/Non ou Annuler/Confirmer.
 * Utilise ModalComponent en interne.
 * 
 * Options :
 * - title: titre du dialogue
 * - message: message de confirmation
 * - confirmText: texte du bouton de confirmation (par défaut: 'Confirm')
 * - cancelText: texte du bouton d'annulation (par défaut: 'Cancel')
 * - type: 'danger' (rouge) | 'warning' (orange) | 'info' (bleu) | 'success' (vert)
 * - icon: icône à afficher (ex: 'trash', 'alert', 'info')
 * 
 * Événements :
 * - confirm: émis quand l'utilisateur confirme
 * - cancel: émis quand l'utilisateur annule
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <div class="confirm-dialog-overlay" [class.open]="open()">
      <div class="confirm-dialog" [class]="type() + ' ' + size()">
        <div class="confirm-dialog-icon" [class]="type()">
          @if (icon()) {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              @if (icon() === 'trash') {
                <polyline points="3,6 5,6 21,6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              } @else if (icon() === 'alert') {
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12" y2="17"/>
              } @else if (icon() === 'info') {
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="16" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12.01" y2="8"/>
              } @else if (icon() === 'warning') {
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12" y2="17"/>
              } @else if (icon() === 'question') {
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 16v-4"/>
                <path d="M12 8h.01"/>
              } @else {
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              }
            </svg>
          } @else {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          }
        </div>
        
        <div class="confirm-dialog-content">
          <h3 class="confirm-dialog-title">{{ title() | translate }}</h3>
          <p class="confirm-dialog-message">{{ message() | translate }}</p>
        </div>
        
        <div class="confirm-dialog-actions">
          <button class="btn btn-secondary" (click)="onCancel()">
            {{ cancelText() | translate }}
          </button>
          <button class="btn" [class.btn-primary]="type() !== 'danger'" [class.btn-danger]="type() === 'danger'" (click)="onConfirm()">
            {{ confirmText() | translate }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .confirm-dialog-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: var(--z-modal-backdrop);
      opacity: 0;
      visibility: hidden;
      transition: opacity var(--transition), visibility var(--transition);
    }
    
    .confirm-dialog-overlay.open {
      opacity: 1;
      visibility: visible;
    }
    
    .confirm-dialog {
      background: var(--surface);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-xl);
      max-width: 100%;
      width: var(--dialog-width, 420px);
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      transform: scale(0.9);
      opacity: 0;
      transition: transform var(--transition), opacity var(--transition);
    }
    
    .confirm-dialog-overlay.open .confirm-dialog {
      transform: scale(1);
      opacity: 1;
    }
    
    .confirm-dialog-sm {
      --dialog-width: 350px;
    }
    
    .confirm-dialog-md {
      --dialog-width: 420px;
    }
    
    .confirm-dialog-lg {
      --dialog-width: 500px;
    }
    
    .confirm-dialog-icon {
      padding: var(--space-lg);
      text-align: center;
    }
    
    .confirm-dialog-icon svg {
      width: 48px;
      height: 48px;
    }
    
    .confirm-dialog-icon.danger svg {
      stroke: var(--danger);
    }
    
    .confirm-dialog-icon.warning svg {
      stroke: var(--warning);
    }
    
    .confirm-dialog-icon.info svg {
      stroke: var(--info);
    }
    
    .confirm-dialog-icon.success svg {
      stroke: var(--success);
    }
    
    .confirm-dialog-content {
      padding: 0 var(--space-lg) var(--space-md);
      text-align: center;
    }
    
    .confirm-dialog-title {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 var(--space-sm) 0;
    }
    
    .confirm-dialog-message {
      font-size: var(--font-size-base);
      color: var(--text-secondary);
      margin: 0;
      line-height: 1.6;
    }
    
    .confirm-dialog-actions {
      display: flex;
      justify-content: center;
      gap: var(--space-sm);
      padding: var(--space-lg);
      border-top: 1px solid var(--border-light);
      background: var(--bg-tertiary);
    }
    
    .confirm-dialog-actions button {
      min-width: 100px;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .confirm-dialog {
        width: 90%;
        max-width: 400px;
      }
      
      .confirm-dialog-icon {
        padding: var(--space-md);
      }
      
      .confirm-dialog-icon svg {
        width: 36px;
        height: 36px;
      }
      
      .confirm-dialog-content {
        padding: 0 var(--space-md) var(--space-sm);
      }
      
      .confirm-dialog-actions {
        padding: var(--space-md);
        flex-direction: column;
      }
      
      .confirm-dialog-actions button {
        width: 100%;
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .confirm-dialog-overlay,
      .confirm-dialog {
        transition: none;
      }
      
      .confirm-dialog-overlay.open .confirm-dialog {
        transform: none;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class ConfirmDialogComponent {
  open = input<boolean>(false);
  title = input<string>('confirm.title');
  message = input<string>('confirm.message');
  confirmText = input<string>('confirm.confirm');
  cancelText = input<string>('confirm.cancel');
  type = input<'danger' | 'warning' | 'info' | 'success'>('info');
  icon = input<'trash' | 'alert' | 'info' | 'warning' | 'question' | ''>('alert');
  size = input<'sm' | 'md' | 'lg'>('md');
  
  confirmEvent = output<void>();
  cancelEvent = output<void>();
  
  onConfirm(): void {
    this.confirmEvent.emit();
  }
  
  onCancel(): void {
    this.cancelEvent.emit();
  }
}
