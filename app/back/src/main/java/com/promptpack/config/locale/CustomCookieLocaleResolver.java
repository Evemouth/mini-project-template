package com.promptpack.config.locale;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.servlet.i18n.AbstractLocaleResolver;

import java.util.Locale;

/**
 * Implémentation personnalisée de LocaleResolver qui utilise un cookie.
 * Compatible avec Spring 6.x+ où CookieLocaleResolver n'a plus les méthodes setCookieName/setCookieMaxAge.
 */
public class CustomCookieLocaleResolver extends AbstractLocaleResolver {

    private static final String COOKIE_NAME = "app_language";
    private static final int COOKIE_MAX_AGE = 365 * 24 * 60 * 60; // 1 an
    private Locale defaultLocale = Locale.FRENCH;

    @Override
    public Locale resolveLocale(HttpServletRequest request) {
        String localeStr = getCookieValue(request, COOKIE_NAME);
        if (localeStr != null && !localeStr.isEmpty()) {
            return Locale.forLanguageTag(localeStr);
        }
        return defaultLocale;
    }

    @Override
    public void setLocale(HttpServletRequest request, HttpServletResponse response, Locale locale) {
        setCookie(response, COOKIE_NAME, locale.toLanguageTag(), COOKIE_MAX_AGE);
    }

    private String getCookieValue(HttpServletRequest request, String cookieName) {
        jakarta.servlet.http.Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (jakarta.servlet.http.Cookie cookie : cookies) {
                if (cookieName.equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }

    private void setCookie(HttpServletResponse response, String name, String value, int maxAge) {
        jakarta.servlet.http.Cookie cookie = new jakarta.servlet.http.Cookie(name, value);
        cookie.setPath("/");
        cookie.setMaxAge(maxAge);
        cookie.setHttpOnly(true);
        response.addCookie(cookie);
    }

    public void setDefaultLocale(Locale defaultLocale) {
        this.defaultLocale = defaultLocale;
    }
}
