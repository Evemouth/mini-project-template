import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

/**
 * Pipe partagé de formatage de date relatif, localisé (fr, en, ar).
 *
 * - même jour        : "Aujourd'hui, 14:32"
 * - veille           : "Hier, 21:05"
 * - moins de 7 jours : "Lun. 30 nov., 09:12"
 * - sinon            : "30 nov. 2026"
 *
 * Avec l'argument 'full' : date complète pour infobulle
 * ("lundi 30 novembre 2026 à 09:12").
 *
 * Impure pour réagir aux changements de langue.
 */
@Pipe({
  name: 'formatDate',
  standalone: true,
  pure: false
})
export class FormatDatePipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  private static readonly LOCALES: Record<string, string> = {
    fr: 'fr-FR',
    en: 'en-US',
    ar: 'ar-EG'
  };

  private static readonly DAY_WORDS: Record<string, { today: string; yesterday: string }> = {
    fr: { today: "Aujourd'hui", yesterday: 'Hier' },
    en: { today: 'Today', yesterday: 'Yesterday' },
    ar: { today: 'اليوم', yesterday: 'أمس' }
  };

  transform(value: string | number | Date | null | undefined, mode: 'short' | 'full' = 'short'): string {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return '';

    const lang = (this.translate.currentLang || 'fr').split('-')[0];
    const locale = FormatDatePipe.LOCALES[lang] || FormatDatePipe.LOCALES['fr'];

    if (mode === 'full') {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }).format(date);
    }

    const now = new Date();
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);

    const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);
    const words = FormatDatePipe.DAY_WORDS[lang] || FormatDatePipe.DAY_WORDS['fr'];

    if (dayDiff <= 0) return `${words.today}, ${time}`;
    if (dayDiff === 1) return `${words.yesterday}, ${time}`;
    if (dayDiff < 7) {
      const datePart = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
      return `${datePart}, ${time}`;
    }
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  }
}
