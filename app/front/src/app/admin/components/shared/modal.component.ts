import { Component, input, output, signal, OnInit, OnDestroy, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Composant Modal
 * 
 * Fenêtre modale réutilisable avec:
 * - Titre
 * - Contenu (via ng-content)
 * - Boutons d'action
 * - Fermeture via bouton X, clic sur le fond, ou Échap
 * - Animation d'apparition (fade + slide)
 * - Piège de focus (focus trap)
 * 
 * Utilisation :
 * <app-modal [open]="isOpen" (close)="closeModal()">
 *   <h2>Titre</h2>
 *   <p>Contenu...</p>
 * </app-modal>
 */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    @if (open()) {
      <div class="modal-backdrop" (click)="closeBackdrop()" aria-hidden="true"></div>
      <div 
        class="modal-container"
        role="dialog"
        [attr.aria-modal]="true"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="contentId"
        tabindex="-1"
        (keydown)="handleKeydown($event)"
      >
        <div class="modal" [class]="size()">
          <div class="modal-header">
            <h2 [id]="titleId" class="modal-title">{{ title() }}</h2>
            <button 
              class="modal-close"
              (click)="close()"
              [attr.aria-label]="'modal.close' | translate"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
          
          <div [id]="contentId" class="modal-content">
            <ng-content />
          </div>
          
          @if (showActions()) {
            <div class="modal-actions">
              @if (cancelText()) {
                <button class="btn btn-secondary" (click)="onCancel()">
                  {{ cancelText() }}
                </button>
              }
              @if (confirmText()) {
                <button class="btn btn-primary" (click)="onConfirm()">
                  {{ confirmText() }}
                </button>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      z-index: var(--z-modal-backdrop);
      animation: fadeIn 0.2s ease-out;
    }
    
    .modal-container {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: var(--z-modal);
      padding: var(--space-lg);
    }
    
    .modal {
      background: var(--surface);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-xl);
      max-width: 100%;
      width: var(--modal-width, 500px);
      max-height: 90vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: slideIn 0.3s ease-out;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    
    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateY(-20px) scale(0.95);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
    
    .modal-sm {
      --modal-width: 400px;
    }
    
    .modal-md {
      --modal-width: 500px;
    }
    
    .modal-lg {
      --modal-width: 700px;
    }
    
    .modal-xl {
      --modal-width: 900px;
      max-width: 90vw;
    }
    
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-lg);
      border-bottom: 1px solid var(--border-light);
    }
    
    .modal-title {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }
    
    .modal-close {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: none;
      border-radius: var(--radius);
      background: transparent;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all var(--transition);
    }
    
    .modal-close:hover {
      background: var(--surface-hover);
      color: var(--text-primary);
    }
    
    .modal-close:focus {
      outline: none;
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.3);
    }
    
    .modal-close svg {
      width: 20px;
      height: 20px;
      stroke: currentColor;
    }
    
    .modal-content {
      padding: var(--space-lg);
      overflow-y: auto;
      flex: 1;
    }
    
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-sm);
      padding: var(--space-lg);
      border-top: 1px solid var(--border-light);
      background: var(--bg-tertiary);
    }
    
    /* Focus trap */
    .modal-container:focus {
      outline: none;
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .modal-container {
        padding: var(--space-md);
      }
      
      .modal {
        width: 100%;
        max-height: 95vh;
      }
      
      .modal-header {
        padding: var(--space-md);
      }
      
      .modal-content {
        padding: var(--space-md);
      }
      
      .modal-actions {
        padding: var(--space-md);
        flex-wrap: wrap-reverse;
      }
      
      .modal-actions button {
        flex: 1;
        min-width: 120px;
      }
    }
    
    @media (prefers-reduced-motion: reduce) {
      .modal-backdrop,
      .modal {
        animation: none;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class ModalComponent implements OnInit, OnDestroy {
  open = input<boolean>(false);
  title = input<string>('');
  size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  cancelText = input<string>('');
  confirmText = input<string>('');
  
  closeEvent = output<void>();
  cancelEvent = output<void>();
  confirmEvent = output<void>();
  
  readonly contentId = 'modal-content-' + Math.random().toString(36).substr(2, 9);
  readonly titleId = 'modal-title-' + Math.random().toString(36).substr(2, 9);
  
  previousActiveElement: HTMLElement | null = null;
  
  constructor(private el: ElementRef) {}
  
  ngOnInit(): void {
    if (this.open()) {
      this.trapFocus();
    }
  }
  
  ngOnDestroy(): void {
    this.restoreFocus();
  }
  
  showActions = () => this.cancelText() || this.confirmText();
  
  close(): void {
    this.closeEvent.emit();
    this.restoreFocus();
  }
  
  closeBackdrop(): void {
    if (this.closeOnBackdrop()) {
      this.close();
    }
  }
  
  closeOnBackdrop = () => true;
  
  onCancel(): void {
    this.cancelEvent.emit();
    this.close();
  }
  
  onConfirm(): void {
    this.confirmEvent.emit();
    this.close();
  }
  
  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.close();
    } else if (event.key === 'Tab') {
      this.handleTabKey(event);
    }
  }
  
  private trapFocus(): void {
    this.previousActiveElement = document.activeElement as HTMLElement;
    const focusableElements = this.getFocusableElements();
    if (focusableElements.length > 0) {
      (focusableElements[0] as HTMLElement).focus();
    }
  }
  
  private restoreFocus(): void {
    if (this.previousActiveElement) {
      this.previousActiveElement.focus();
      this.previousActiveElement = null;
    }
  }
  
  private getFocusableElements(): HTMLElement[] {
    const modal = this.el.nativeElement.querySelector('.modal') as HTMLElement;
    if (!modal) return [];
    
    return Array.from(modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )) as HTMLElement[];
  }
  
  private handleTabKey(event: KeyboardEvent): void {
    const focusableElements = this.getFocusableElements();
    if (focusableElements.length === 0) return;
    
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    if (event.shiftKey && document.activeElement === firstElement) {
      // Shift+Tab sur le premier élément → aller au dernier
      event.preventDefault();
      (lastElement as HTMLElement).focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      // Tab sur le dernier élément → aller au premier
      event.preventDefault();
      (firstElement as HTMLElement).focus();
    }
  }
}
