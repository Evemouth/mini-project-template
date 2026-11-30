package com.promptpack.config.locale;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.i18n.CookieLocaleResolver;
import org.springframework.web.servlet.i18n.LocaleChangeInterceptor;

import java.util.Locale;

/**
 * Configuration pour la gestion de la locale (i18n) dans Spring Boot.
 * Utilise un cookie pour stocker la langue préférée de l'utilisateur.
 */
@Configuration
public class LocaleResolverConfig implements WebMvcConfigurer {

    /**
     * Définit le LocaleResolver qui lit la locale à partir d'un cookie.
     * Si aucun cookie n'est présent, utilise la locale par défaut (fr).
     */
    @Bean
    public LocaleResolver localeResolver() {
        CookieLocaleResolver cookieLocaleResolver = new CookieLocaleResolver();
        cookieLocaleResolver.setCookieName("app_language");
        cookieLocaleResolver.setCookieMaxAge(365 * 24 * 60 * 60); // 1 an
        cookieLocaleResolver.setDefaultLocale(Locale.FRENCH); // Langue par défaut: Français
        return cookieLocaleResolver;
    }

    /**
     * Définit l'intercepteur pour changer la locale via un paramètre de requête.
     * Exemple: /any-path?lang=fr
     */
    @Bean
    public LocaleChangeInterceptor localeChangeInterceptor() {
        LocaleChangeInterceptor localeChangeInterceptor = new LocaleChangeInterceptor();
        localeChangeInterceptor.setParamName("lang");
        return localeChangeInterceptor;
    }

    /**
     * Enregistre l'intercepteur dans le registre des intercepteurs.
     */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(localeChangeInterceptor());
    }
}
