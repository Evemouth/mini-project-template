package com.promptpack.config.locale;

import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;

import java.util.Locale;

/**
 * Service pour traduire les messages dans le backend.
 * Utilise le MessageSource configuré pour récupérer les messages
 * dans la langue actuelle de l'utilisateur.
 */
@Service
public class TranslationService {

    private final MessageSource messageSource;

    public TranslationService(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    /**
     * Traduit un message avec la locale actuelle.
     * 
     * @param code Code du message
     * @param args Arguments pour le message (optionnel)
     * @return Le message traduit
     */
    public String translate(String code, Object... args) {
        Locale locale = LocaleContextHolder.getLocale();
        return messageSource.getMessage(code, args, code, locale);
    }

    /**
     * Traduit un message avec une locale spécifique.
     * 
     * @param code Code du message
     * @param locale Locale à utiliser
     * @param args Arguments pour le message (optionnel)
     * @return Le message traduit
     */
    public String translate(String code, Locale locale, Object... args) {
        return messageSource.getMessage(code, args, code, locale);
    }

    /**
     * Traduit un message avec une langue spécifique.
     * 
     * @param code Code du message
     * @param language Code de la langue (fr, en, ar)
     * @param args Arguments pour le message (optionnel)
     * @return Le message traduit
     */
    public String translate(String code, String language, Object... args) {
        Locale locale = new Locale(language);
        return messageSource.getMessage(code, args, code, locale);
    }

    /**
     * Récupère la locale actuelle.
     */
    public Locale getCurrentLocale() {
        return LocaleContextHolder.getLocale();
    }

    /**
     * Récupère le code de la langue actuelle.
     */
    public String getCurrentLanguage() {
        return LocaleContextHolder.getLocale().getLanguage();
    }

    /**
     * Vérifie si la langue est supportée.
     */
    public boolean isSupportedLanguage(String language) {
        return language != null && 
               (language.equals("fr") || 
                language.equals("en") || 
                language.equals("ar"));
    }
}
