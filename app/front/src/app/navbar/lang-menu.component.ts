import { Component, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { TranslationService } from '../translation.service';

/**
 * Sélecteur de langue compact (FR / EN / AR) pour la navbar boutique.
 * La langue affichée est toujours celle du TranslationService, mémorisée en localStorage.
 */
@Component({
  selector: 'app-lang-menu',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <div class="lang-wrap">
      <button
        type="button"
        class="lang-btn"
        (click)="toggle($event)"
        [attr.aria-expanded]="open()"
        aria-haspopup="listbox"
        [attr.aria-label]="'language.select' | translate"
      >
        <span class="lang-code">{{ current().toUpperCase() }}</span>
        <svg class="chevron" [class.rotated]="open()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      @if (open()) {
        <ul class="lang-menu" role="listbox" [attr.aria-label]="'language.select' | translate">
          @for (l of langs; track l.code) {
            <li role="option" [attr.aria-selected]="l.code === current()">
              <button
                type="button"
                class="lang-option"
                [class.active]="l.code === current()"
                (click)="select(l.code)"
              >
                <span class="lang-code">{{ l.code.toUpperCase() }}</span>
                <span class="lang-name">{{ l.nativeName }}</span>
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: [`
    .lang-wrap { position: relative; }

    .lang-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 7px 10px;
      border: 1px solid var(--nav-border);
      border-radius: 10px;
      background: var(--nav-surface);
      color: var(--nav-text);
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      transition: background-color 0.3s, color 0.3s, border-color 0.2s;
    }

    .lang-btn:hover { border-color: var(--nav-accent); color: var(--nav-accent); }
    .lang-btn:focus-visible { outline: 2px solid var(--nav-accent); outline-offset: 2px; }

    .chevron { width: 13px; height: 13px; transition: transform 0.2s ease; }
    .chevron.rotated { transform: rotate(180deg); }

    .lang-menu {
      position: absolute;
      top: calc(100% + 8px);
      inset-inline-end: 0;
      min-width: 140px;
      margin: 0;
      padding: 6px;
      list-style: none;
      background: var(--nav-surface);
      border: 1px solid var(--nav-border);
      border-radius: 12px;
      box-shadow: var(--nav-shadow);
      z-index: 1100;
      animation: langZoom 0.18s ease-out both;
    }

    .lang-option {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 8px 10px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: var(--nav-text);
      font-size: 0.85rem;
      cursor: pointer;
      text-align: start;
      transition: background-color 0.15s;
    }

    .lang-option:hover { background: var(--nav-hover); }
    .lang-option.active { background: var(--nav-hover); color: var(--nav-accent); font-weight: 700; }
    .lang-option .lang-code { font-weight: 700; font-size: 0.75rem; }
    .lang-option .lang-name { color: var(--nav-muted); }

    @keyframes langZoom {
      from { opacity: 0; transform: scale(0.92) translateY(-6px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    @media (prefers-reduced-motion: reduce) {
      .lang-menu { animation: none; }
      .chevron { transition: none; }
    }
  `]
})
export class LangMenuComponent {
  private readonly translation = inject(TranslationService);

  readonly langs = this.translation.supportedLanguages;
  readonly current = signal(this.translation.getCurrentLanguage());
  readonly open = signal(false);

  toggle(event: Event): void {
    event.stopPropagation();
    this.open.update(v => !v);
  }

  select(code: string): void {
    // setLanguage : met à jour ngx-translate, la direction RTL et localStorage
    this.translation.setLanguage(code);
    this.current.set(this.translation.getCurrentLanguage());
    this.open.set(false);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
