package com.promptpack.config.locale;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;

/**
 * Contrôleur REST pour exposer les messages traduits via l'API.
 * Permet aux clients de récupérer des messages dans une langue spécifique.
 */
@RestController
@RequestMapping("/api/translations")
public class TranslationController {

    private final TranslationService translationService;

    public TranslationController(TranslationService translationService) {
        this.translationService = translationService;
    }

    /**
     * Récupère un message traduit dans la langue actuelle.
     * 
     * @param code Code du message
     */
    @GetMapping("/{code}")
    public ResponseEntity<String> getTranslation(@PathVariable String code) {
        String translation = translationService.translate(code);
        return ResponseEntity.ok(translation);
    }

    /**
     * Récupère un message traduit dans une langue spécifique.
     * 
     * @param code Code du message
     * @param lang Code de la langue (fr, en, ar)
     */
    @GetMapping("/{code}/{lang}")
    public ResponseEntity<String> getTranslation(@PathVariable String code, @PathVariable String lang) {
        if (!translationService.isSupportedLanguage(lang)) {
            return ResponseEntity.badRequest().body("Unsupported language: " + lang);
        }
        String translation = translationService.translate(code, lang);
        return ResponseEntity.ok(translation);
    }

    /**
     * Récupère un message traduit avec des paramètres.
     * 
     * @param code Code du message
     * @param params Paramètres pour le message (ex: {"min": 5})
     */
    @PostMapping("/{code}")
    public ResponseEntity<String> getTranslationWithParams(
            @PathVariable String code,
            @RequestBody Map<String, Object> params) {
        String translation = translationService.translate(code, params.values().toArray());
        return ResponseEntity.ok(translation);
    }

    /**
     * Récupère la langue actuelle du serveur.
     */
    @GetMapping("/current-language")
    public ResponseEntity<String> getCurrentLanguage() {
        return ResponseEntity.ok(translationService.getCurrentLanguage());
    }

    /**
     * Récupère toutes les langues supportées.
     */
    @GetMapping("/supported-languages")
    public ResponseEntity<String[]> getSupportedLanguages() {
        return ResponseEntity.ok(new String[]{"fr", "en", "ar"});
    }
}
