import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Pied de page de la boutique (toutes les pages client).
 * N'est affiché que lorsque la navbar boutique est visible
 * (pas sur /login, /register ni /admin/**).
 */
@Component({
  selector: 'app-shop-footer',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  template: `
    <footer class="shop-footer">
      <div class="footer-inner">
        <a class="footer-brand" routerLink="/">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
          <span>{{ 'app.title' | translate }}</span>
        </a>
        <nav class="footer-links" [attr.aria-label]="'nav.catalog' | translate">
          <a routerLink="/">{{ 'nav.catalog' | translate }}</a>
          <a routerLink="/orders">{{ 'nav.orders' | translate }}</a>
          <a routerLink="/messages/inbox">{{ 'nav.messages' | translate }}</a>
        </nav>
        <p class="footer-copy">{{ 'catalog.footer_copy' | translate }}</p>
      </div>
    </footer>
  `,
  styles: [`
    .shop-footer {
      --ft-border: var(--border-light, #e5e7eb);
      --ft-text: var(--text-secondary, #6b7280);
      --ft-accent: var(--accent-500, #6366f1);
      border-top: 1px solid var(--ft-border);
      background: var(--surface, #ffffff);
      color: var(--ft-text);
      transition: background-color 0.3s ease, border-color 0.3s ease;
    }

    .footer-inner {
      max-width: 1200px;
      margin: 0 auto;
      padding: 1.6rem 24px;
      display: flex;
      align-items: center;
      gap: 1.2rem;
      flex-wrap: wrap;
    }

    .footer-brand {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      color: var(--text-primary, #1a1a2e);
      font-weight: 800;
      text-decoration: none;
    }

    .footer-brand svg { width: 20px; height: 20px; color: var(--ft-accent); }

    .footer-links {
      display: flex;
      gap: 1rem;
      margin-inline: auto;
    }

    .footer-links a {
      color: var(--ft-text);
      font-size: 0.88rem;
      font-weight: 500;
      text-decoration: none;
      transition: color 0.2s ease;
    }

    .footer-links a:hover { color: var(--ft-accent); }

    .footer-copy {
      margin: 0;
      font-size: 0.8rem;
      color: var(--ft-text);
    }

    @media (max-width: 700px) {
      .footer-inner { flex-direction: column; text-align: center; gap: 0.7rem; }
      .footer-links { margin-inline: 0; }
    }
  `]
})
export class ShopFooterComponent {}
