import { Injectable, inject } from '@angular/core';
import { ToastComponent, ToastType } from './toast.component';

/**
 * Service pour gérer les notifications toast.
 * Crée et gère les toasts de notification dans l'application.
 */
@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toasts: ToastComponent[] = [];
  private container: HTMLElement | null = null;

  /**
   * Crée un conteneur pour les toasts s'il n'existe pas.
   */
  private ensureContainer(): void {
    if (this.container) return;
    
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    this.container.style.cssText = `
      position: fixed;
      top: var(--space-lg);
      right: var(--space-lg);
      z-index: 10000;
      display: flex;
      flex-direction: column;
      gap: var(--space-md);
      pointer-events: none;
    `;
    
    document.body.appendChild(this.container);
  }

  /**
   * Crée un toast.
   */
  private createToast(
    message: string,
    type: ToastType = 'info',
    duration: number = 3000
  ): ToastComponent {
    this.ensureContainer();
    
    if (!this.container) {
      throw new Error('Toast container not found');
    }

    // Crée dynamiquement un toast component
    // Dans une vraie implémentation, on utiliserait ComponentFactoryResolver
    // mais pour simplifier, on va juste créer un élément div avec les styles
    const toastEl = document.createElement('div');
    toastEl.className = `toast toast-${type}`;
    toastEl.style.cssText = `
      position: relative;
      pointer-events: auto;
      padding: var(--space-md) var(--space-lg);
      background: var(--surface);
      border-radius: var(--radius);
      border-left: 4px solid var(--accent-500);
      box-shadow: var(--shadow-lg);
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      display: flex;
      align-items: center;
      gap: var(--space-md);
      animation: slideIn 0.3s ease-out;
      min-width: 300px;
      max-width: 400px;
    `;

    // Définir la couleur de la bordure selon le type
    const borderColors: Record<ToastType, string> = {
      success: 'var(--success-500)',
      error: 'var(--danger-500)',
      warning: 'var(--warning-500)',
      info: 'var(--info-500)'
    };
    toastEl.style.borderLeftColor = borderColors[type];

    // Ajouter une icône
    const iconEl = document.createElement('span');
    iconEl.className = 'toast-icon';
    iconEl.style.cssText = `
      width: 20px;
      height: 20px;
      flex-shrink: 0;
    `;
    iconEl.innerHTML = this.getIcon(type);
    toastEl.appendChild(iconEl);

    // Ajouter le message
    const messageEl = document.createElement('span');
    messageEl.className = 'toast-message';
    messageEl.textContent = message;
    toastEl.appendChild(messageEl);

    // Ajouter un bouton de fermeture
    const closeEl = document.createElement('button');
    closeEl.className = 'toast-close';
    closeEl.style.cssText = `
      background: none;
      border: none;
      cursor: pointer;
      padding: 0;
      margin-left: auto;
      stroke: var(--text-secondary);
      pointer-events: auto;
    `;
    closeEl.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    `;
    closeEl.addEventListener('click', () => {
      this.dismissToast(toastEl);
    });
    toastEl.appendChild(closeEl);

    // Ajouter au conteneur
    this.container.appendChild(toastEl);

    // Auto-dismiss après la durée
    if (duration > 0) {
      setTimeout(() => {
        this.dismissToast(toastEl);
      }, duration);
    }

    // Retourner un objet qui ressemble à ToastComponent
    return {
      message,
      type,
      duration,
      element: toastEl,
      dismiss: () => this.dismissToast(toastEl)
    } as any as ToastComponent;
  }

  /**
   * Supprime un toast.
   */
  private dismissToast(toastEl: HTMLElement): void {
    toastEl.style.animation = 'slideOut 0.3s ease-in forwards';
    setTimeout(() => {
      if (toastEl.parentNode) {
        toastEl.parentNode.removeChild(toastEl);
      }
    }, 300);
  }

  /**
   * Retourne l'icône SVG selon le type.
   */
  private getIcon(type: ToastType): string {
    const icons: Record<ToastType, string> = {
      success: `
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--success-500)" stroke-width="2" width="20" height="20">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      `,
      error: `
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--danger-500)" stroke-width="2" width="20" height="20">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
      `,
      warning: `
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--warning-500)" stroke-width="2" width="20" height="20">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      `,
      info: `
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--info-500)" stroke-width="2" width="20" height="20">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
      `
    };
    return icons[type];
  }

  /**
   * Affiche un toast de succès.
   */
  showSuccess(message: string, duration: number = 3000): ToastComponent {
    return this.createToast(message, 'success', duration);
  }

  /**
   * Affiche un toast d'erreur.
   */
  showError(message: string, duration: number = 3000): ToastComponent {
    return this.createToast(message, 'error', duration);
  }

  /**
   * Affiche un toast d'avertissement.
   */
  showWarning(message: string, duration: number = 3000): ToastComponent {
    return this.createToast(message, 'warning', duration);
  }

  /**
   * Affiche un toast d'information.
   */
  showInfo(message: string, duration: number = 3000): ToastComponent {
    return this.createToast(message, 'info', duration);
  }

  /**
   * Supprime tous les toasts.
   */
  clearAll(): void {
    if (this.container) {
      while (this.container.firstChild) {
        this.container.removeChild(this.container.firstChild);
      }
    }
  }
}
