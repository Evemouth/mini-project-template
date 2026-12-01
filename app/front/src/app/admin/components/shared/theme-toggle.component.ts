import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';

/**
 * Composant ThemeToggle
 * 
 * Bascule entre les thèmes clair et sombre.
 * - Icônes : soleil (clair) / lune (sombre)
 * - Mémorisation : localStorage
 * - Animation : transition douce (300ms)
 */
@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  template: `
    <button
      class="theme-toggle"
      (click)="toggleTheme()"
      [attr.aria-label]="isDark() ? ('admin.toggle_light' | translate) : ('admin.toggle_dark' | translate)"
      [attr.aria-pressed]="isDark()"
    >
      @if (isDark()) {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="5"/>
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
        </svg>
      } @else {
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      }
    </button>
  `,
  styles: [`
    .theme-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--text-secondary);
      cursor: pointer;
      transition: all var(--transition-slow);
    }
    
    .theme-toggle:hover {
      background: var(--surface-hover);
      color: var(--accent-500);
    }
    
    .theme-toggle:focus {
      outline: none;
      box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
    }
    
    .theme-toggle svg {
      width: 22px;
      height: 22px;
      stroke: currentColor;
    }
    
    .theme-toggle:active {
      transform: scale(0.95);
    }
  `],
  host: {
    'class': 'block',
  }
})
export class ThemeToggleComponent implements OnInit {
  private readonly storageKey = 'promptpack-admin-theme';
  
  isDark = signal(false);
  
  ngOnInit(): void {
    // Charger le thème depuis localStorage ou détecter la préférence système
    const savedTheme = localStorage.getItem(this.storageKey);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    this.isDark.set(savedTheme === 'dark' || (!savedTheme && prefersDark));
    this.applyTheme();
    
    // Écouter les changements de préférence système
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem(this.storageKey)) {
        this.isDark.set(e.matches);
        this.applyTheme();
      }
    });
  }
  
  toggleTheme(): void {
    this.isDark.update(v => !v);
    this.applyTheme();
    localStorage.setItem(this.storageKey, this.isDark() ? 'dark' : 'light');
  }
  
  private applyTheme(): void {
    document.documentElement.setAttribute('data-theme', this.isDark() ? 'dark' : 'light');
  }
}
