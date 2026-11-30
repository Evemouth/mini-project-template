package com.promptpack.config.locale;

import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ReloadableResourceBundleMessageSource;

/**
 * Configuration pour le MessageSource qui charge les messages i18n.
 * Charge les fichiers messages_*.properties à partir du classpath.
 */
@Configuration
public class MessageSourceConfig {

    @Bean
    public MessageSource messageSource() {
        ReloadableResourceBundleMessageSource messageSource = 
            new ReloadableResourceBundleMessageSource();
        
        // Spécifie les basenames des fichiers de messages
        // Spring va automatiquement ajouter le suffixe _<locale> et l'extension .properties
        messageSource.setBasenames(
            "classpath:messages/messages"
        );
        
        // Définit le jeu de caractères par défaut
        messageSource.setDefaultEncoding("UTF-8");
        
        // Définit la durée de cache (en secondes) pour permettre le rechargement
        messageSource.setCacheSeconds(3600);
        
        // Permet de tomber sur le message par défaut si aucun message n'est trouvé
        messageSource.setUseCodeAsDefaultMessage(true);
        
        return messageSource;
    }
}
