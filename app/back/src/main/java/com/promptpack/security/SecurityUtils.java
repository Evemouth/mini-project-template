package com.promptpack.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Utilitaires pour récupérer l'utilisateur authentifié.
 */
public class SecurityUtils {

    /**
     * Récupère l'email de l'utilisateur authentifié depuis le JWT.
     * @return l'email ou null si non authentifié
     */
    public static String getAuthenticatedUserEmail() {
        SecurityContext securityContext = SecurityContextHolder.getContext();
        Authentication authentication = securityContext.getAuthentication();
        
        if (authentication != null && authentication.isAuthenticated()) {
            return authentication.getName();
        }
        
        return null;
    }

    /**
     * Récupère le rôle de l'utilisateur authentifié.
     * @return le rôle ou null si non authentifié
     */
    public static String getAuthenticatedUserRole() {
        SecurityContext securityContext = SecurityContextHolder.getContext();
        Authentication authentication = securityContext.getAuthentication();
        
        if (authentication != null && authentication.isAuthenticated() && authentication.getAuthorities() != null) {
            return authentication.getAuthorities().stream()
                    .findFirst()
                    .map(Object::toString)
                    .map(role -> role.replace("ROLE_", ""))
                    .orElse(null);
        }
        
        return null;
    }

    /**
     * Vérifie si l'utilisateur est authentifié.
     */
    public static boolean isAuthenticated() {
        SecurityContext securityContext = SecurityContextHolder.getContext();
        Authentication authentication = securityContext.getAuthentication();
        
        return authentication != null && authentication.isAuthenticated();
    }

    /**
     * Vérifie si l'utilisateur a le rôle ADMIN.
     */
    public static boolean isAdmin() {
        String role = getAuthenticatedUserRole();
        return "ADMIN".equals(role);
    }
}
