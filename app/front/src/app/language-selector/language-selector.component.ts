import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { TranslationService } from '../translation.service';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule],
  template: `
    <div class="language-selector">
      <select 
        [(ngModel)]="currentLang" 
        (change)="onLanguageChange($event)"
        class="form-select language-select"
        [attr.aria-label]="'language.select' | translate"
      >
        <option *ngFor="let lang of languages" [value]="lang.code">
          {{ lang.nativeName }}
        </option>
      </select>
    </div>
  `,
  styles: [`
    .language-selector {
      display: inline-block;
      margin-left: 1rem;
    }
    
    .language-select {
      padding: 0.5rem;
      border-radius: 4px;
      border: 1px solid #ccc;
      background-color: white;
      cursor: pointer;
      font-size: 1rem;
      font-family: inherit;
    }
    
    .language-select:focus {
      outline: none;
      border-color: #007bff;
      box-shadow: 0 0 0 0.25rem rgba(0, 123, 255, 0.25);
    }
    
    /* RTL support for Arabic */
    [dir="rtl"] .language-select {
      direction: rtl;
    }
    
    [dir="rtl"] .language-selector {
      margin-right: 1rem;
      margin-left: 0;
    }
  `]
})
export class LanguageSelectorComponent {
  translationService = inject(TranslationService);
  
  currentLang: string;
  languages = this.translationService.supportedLanguages;
  
  constructor() {
    this.currentLang = this.translationService.getCurrentLanguage();
  }
  
  onLanguageChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.translationService.changeLanguage(target.value);
  }
}
