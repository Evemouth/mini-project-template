package com.promptpack.config.locale;

import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;

/**
 * Contrôleur REST pour gérer la langue de l'application.
 * Permet aux clients de changer la langue via l'API.
 */
@RestController
@RequestMapping("/api/language")
public class LanguageController {

    /**
     * Récupère la langue actuelle.
     */
    @GetMapping
    public ResponseEntity<String> getCurrentLanguage() {
        Locale locale = LocaleContextHolder.getLocale();
        return ResponseEntity.ok(locale.getLanguage());
    }

    /**
     * Change la langue de l'application.
     * La nouvelle langue est stockée dans un cookie.
     * 
     * @param language Code de la langue (fr, en, ar)
     */
    @PostMapping("/change")
    public ResponseEntity<String> changeLanguage(@RequestParam String language) {
        // Valider la langue
        if (!isSupportedLanguage(language)) {
            return ResponseEntity.badRequest().body("Unsupported language: " + language);
        }
        
        // Changer la locale (le CookieLocaleResolver va gérer le cookie)
        Locale newLocale = new Locale(language);
        LocaleContextHolder.setLocale(newLocale);
        
        return ResponseEntity.ok().body("Language changed to: " + language);
    }

    /**
     * Vérifie si la langue est supportée.
     */
    private boolean isSupportedLanguage(String language) {
        return language != null && 
               (language.equals("fr") || 
                language.equals("en") || 
                language.equals("ar"));
    }
}
