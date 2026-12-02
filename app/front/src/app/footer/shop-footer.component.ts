import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Pied de page de la boutique : sobre et centré.
 * N'est affiché que lorsque la navbar boutique est visible
 * (pas sur /login, /register ni /admin/**).
 */
@Component({
  selector: 'app-shop-footer',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  template: `
    <footer class="shop-footer">
      <a class="footer-brand" routerLink="/">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
        <span>{{ 'app.title' | translate }}</span>
      </a>
      <p class="footer-made">{{ 'footer.made_by' | translate }}</p>
      <p class="footer-copy">{{ 'footer.copy_2026' | translate }}</p>
    </footer>
  `,
  styles: [`
    .shop-footer {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.3rem;
      padding: 1.4rem 24px 1.6rem;
      border-top: 1px solid var(--border-light, #e5e7eb);
      background: transparent;
      text-align: center;
      transition: border-color 0.3s ease;
    }

    .footer-brand {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      color: var(--text-primary, #1a1a2e);
      font-weight: 800;
      font-size: 0.95rem;
      text-decoration: none;
      transition: color 0.3s ease;
    }

    .footer-brand svg { width: 18px; height: 18px; color: var(--accent-500, #6366f1); }

    .footer-made {
      margin: 0.2rem 0 0;
      font-size: 0.85rem;
      color: var(--text-secondary, #6b7280);
      transition: color 0.3s ease;
    }

    .footer-copy {
      margin: 0;
      font-size: 0.75rem;
      color: var(--text-tertiary, #9ca3af);
      transition: color 0.3s ease;
    }
  `]
})
export class ShopFooterComponent {}
