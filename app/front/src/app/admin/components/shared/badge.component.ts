import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Composant Badge
 * 
 * Pastille colorée pour afficher des labels, statuts, rôles, etc.
 * 
 * Options :
 * - variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info'
 * - size: 'sm' | 'md' | 'lg'
 * - rounded: vrai pour un badge rond (pilule)
 */

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span 
      class="badge"
      [class]="variant()"
      [class.rounded]="rounded()"
      [class]="'size-' + size()"
    >
      <ng-content />
    </span>
  `,
  styles: [`
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 2px 8px;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      line-height: 1;
      border-radius: var(--radius);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      transition: all var(--transition);
    }
    
    .badge.size-sm {
      padding: 2px 6px;
      font-size: 10px;
    }
    
    .badge.size-md {
      padding: 4px 10px;
      font-size: var(--font-size-xs);
    }
    
    .badge.size-lg {
      padding: 6px 14px;
      font-size: var(--font-size-sm);
    }
    
    .badge.rounded {
      border-radius: var(--radius-full);
    }
    
    /* Variants */
    .badge.primary {
      background: rgba(99, 102, 241, 0.15);
      color: var(--accent-500);
    }
    
    .badge.secondary {
      background: var(--bg-tertiary);
      color: var(--text-secondary);
    }
    
    .badge.success {
      background: rgba(34, 197, 94, 0.15);
      color: var(--success-500);
    }
    
    .badge.danger {
      background: rgba(239, 68, 68, 0.15);
      color: var(--danger-500);
    }
    
    .badge.warning {
      background: rgba(245, 158, 11, 0.15);
      color: var(--warning-500);
    }
    
    .badge.info {
      background: rgba(59, 130, 246, 0.15);
      color: var(--info-500);
    }
  `],
  host: {
    'class': 'block',
  }
})
export class BadgeComponent {
  variant = input<'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info'>('secondary');
  size = input<'sm' | 'md' | 'lg'>('md');
  rounded = input<boolean>(true);
}
