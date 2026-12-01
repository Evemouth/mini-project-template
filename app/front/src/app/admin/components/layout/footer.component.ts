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
          &copy; 2026 PromptPack &mdash; Con&ccedil;u et d&eacute;velopp&eacute; par BEN AYED Yasmine & Eve TURCHET
        </span>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background: var(--admin-surface);
      border-top: 1px solid var(--admin-border);
      padding: var(--admin-space-lg) var(--admin-space-xl);
      margin-top: auto;
      width: 100%;
      max-width: 1400px;
    }
    
    .footer-content {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .footer-text {
      font-size: var(--admin-font-size-sm);
      color: var(--admin-text-muted);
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
