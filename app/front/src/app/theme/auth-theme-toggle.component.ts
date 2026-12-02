import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from './theme.service';

/**
 * Bouton soleil/lune des pages d'authentification.
 * Icône animée (rotation + fondu) lors du changement de thème.
 */
@Component({
  selector: 'app-auth-theme-toggle',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <button
      type="button"
      class="auth-theme-toggle"
      (click)="theme.toggle()"
      [attr.aria-label]="'auth.theme_toggle' | translate"
      [attr.aria-pressed]="theme.isDark()"
      [title]="'auth.theme_toggle' | translate"
    >
      <span class="icon-wrap" aria-hidden="true">
        <svg class="icon sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="5"/>
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
        </svg>
        <svg class="icon moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      </span>
    </button>
  `,
  styles: [`
    .auth-theme-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: 1px solid var(--auth-border, #e5e7eb);
      border-radius: 12px;
      background: var(--auth-surface, #fff);
      color: var(--auth-text, #1a1a2e);
      cursor: pointer;
      transition: background-color 0.3s, color 0.3s, border-color 0.3s, transform 0.2s;
    }

    .auth-theme-toggle:hover {
      transform: translateY(-1px);
      color: var(--accent, #6366f1);
      border-color: var(--accent, #6366f1);
    }

    .auth-theme-toggle:focus-visible {
      outline: 2px solid var(--accent, #6366f1);
      outline-offset: 2px;
    }

    .icon-wrap {
      position: relative;
      width: 20px;
      height: 20px;
      display: block;
    }

    .icon {
      position: absolute;
      inset: 0;
      width: 20px;
      height: 20px;
      transition: opacity 0.3s ease, transform 0.3s ease;
    }

    .sun { opacity: 1; transform: rotate(0deg) scale(1); }
    .moon { opacity: 0; transform: rotate(-90deg) scale(0.5); }

    :host-context([data-theme="dark"]) .sun { opacity: 0; transform: rotate(90deg) scale(0.5); }
    :host-context([data-theme="dark"]) .moon { opacity: 1; transform: rotate(0deg) scale(1); }

    @media (prefers-reduced-motion: reduce) {
      .icon { transition: none; }
      .auth-theme-toggle:hover { transform: none; }
    }
  `]
})
export class AuthThemeToggleComponent {
  readonly theme = inject(ThemeService);
}
