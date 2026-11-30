import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';

/**
 * Service pour gérer la traduction et la langue dans l'application.
 * Utilise @ngx-translate/core pour la traduction côté client.
 */
@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private translateService = inject(TranslateService);
  private http = inject(HttpClient);
  
  /**
   * Langues supportées par l'application
   */
  supportedLanguages = [
    { code: 'fr', name: 'Français', nativeName: 'Français' },
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'ar', name: 'العربية', nativeName: 'العربي' }
  ];
  
  /**
   * Langue actuelle
   */
  currentLang: string;
  
  constructor() {
    // Initialiser avec la langue par défaut ou celle stockée
    this.currentLang = this.getStoredLanguage() || this.getBrowserLanguage();
    this.setLanguage(this.currentLang);
  }
  
  /**
   * Récupère la langue stockée dans le localStorage
   */
  private getStoredLanguage(): string | null {
    return localStorage.getItem('app_language');
  }
  
  /**
   * Récupère la langue du navigateur
   */
  private getBrowserLanguage(): string {
    const browserLang = navigator.language.split('-')[0];
    const supported = this.supportedLanguages.map(l => l.code);
    return supported.includes(browserLang) ? browserLang : 'fr';
  }
  
  /**
   * Définit la langue de l'application
   * @param lang Code de la langue (fr, en, ar)
   */
  setLanguage(lang: string): void {
    this.currentLang = lang;
    localStorage.setItem('app_language', lang);
    this.translateService.use(lang);
    
    // Mettre à jour la direction du texte pour l'arabe (RTL)
    this.updateDocumentDirection();
    
    // Synchroniser avec le backend
    this.syncWithBackend(lang);
  }
  
  /**
   * Synchronise la langue avec le backend
   */
  private syncWithBackend(lang: string): void {
    // Note: Endpoint /api/language/change not implemented in backend yet
    // this.http.post('/api/language/change', null, { 
    //   params: { lang } 
    // }).subscribe({
    //   next: () => console.log('Language synced with backend:', lang),
    //   error: (err) => console.error('Failed to sync language with backend:', err)
    // });
    // For now, just log the language change
    console.log('Language changed to:', lang);
  }
  
  /**
   * Met à jour la direction du document en fonction de la langue
   */
  private updateDocumentDirection(): void {
    const isRTL = this.currentLang === 'ar';
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = this.currentLang;
    
    // Ajouter une classe pour le style RTL si nécessaire
    if (isRTL) {
      document.documentElement.classList.add('rtl');
    } else {
      document.documentElement.classList.remove('rtl');
    }
  }
  
  /**
   * Récupère la langue actuelle
   */
  getCurrentLanguage(): string {
    return this.currentLang;
  }
  
  /**
   * Traduit une clé de traduction
   * @param key Clé de traduction (ex: 'app.title')
   * @param params Paramètres optionnels pour l'interpolation
   */
  translate(key: string, params?: Record<string, unknown>): string {
    return this.translateService.instant(key, params);
  }
  
  /**
   * Change de langue
   * @param lang Code de la langue
   */
  changeLanguage(lang: string): void {
    if (this.supportedLanguages.some(l => l.code === lang)) {
      this.setLanguage(lang);
      // Recharger la page pour appliquer la nouvelle langue
      window.location.reload();
    }
  }
  
  /**
   * Vérifie si la langue est en mode RTL
   */
  isRTL(): boolean {
    return this.currentLang === 'ar';
  }
  
  /**
   * Obtient le nom natif de la langue
   * @param langCode Code de la langue
   */
  getLanguageNativeName(langCode: string): string {
    const lang = this.supportedLanguages.find(l => l.code === langCode);
    return lang ? lang.nativeName : langCode;
  }
}
