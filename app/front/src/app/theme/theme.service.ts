import { Injectable, computed, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const THEME_KEY = 'pp_theme';

/**
 * Service de thème global (clair / sombre).
 * - Initialisé depuis localStorage ("pp_theme"), sinon depuis prefers-color-scheme.
 * - Pose data-theme="light|dark" sur <html>.
 * - Mémorise le choix explicite de l'utilisateur.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(this.initialTheme());
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    this.apply(this.theme());

    // Suit la préférence système tant qu'aucun choix explicite n'est mémorisé
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem(THEME_KEY)) {
        this.theme.set(e.matches ? 'dark' : 'light');
        this.apply(this.theme());
      }
    });
  }

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    localStorage.setItem(THEME_KEY, next);
    this.apply(next);
  }

  private initialTheme(): Theme {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private apply(t: Theme): void {
    document.documentElement.setAttribute('data-theme', t);
  }
}
