import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Footer de l'interface admin
 * 
 * Affiche le logo et le copyright avec les noms des développeurs
 */
@Component({
  selector: 'app-admin-footer',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <footer class="footer">
      <div class="footer-content">
        <span class="footer-text">
          &copy; {{ currentYear }} PromptPack &mdash; 
          <span class="footer-names">{{ 'admin.footer_by' | translate }}</span>
        </span>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background: var(--surface);
      border-top: 1px solid var(--border-light);
      padding: var(--space-lg) var(--space-xl);
      margin-top: auto;
    }
    
    .footer-content {
      display: flex;
      align-items: center;
      justify-content: center;
      max-width: 1200px;
      margin: 0 auto;
    }
    
    .footer-text {
      font-size: var(--font-size-sm);
      color: var(--text-tertiary);
      text-align: center;
    }
    
    .footer-names {
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .footer {
        padding: var(--space-md) var(--space-sm);
      }
      
      .footer-text {
        font-size: var(--font-size-xs);
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class FooterComponent {
  currentYear = new Date().getFullYear();
}
