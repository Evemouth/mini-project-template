package com.promptpack.config.locale;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Classe DTO pour les réponses API avec support i18n.
 * Permet de retourner des messages traduits dans les réponses API.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiResponse<T> {
    
    private boolean success;
    private String message;
    private T data;
    private LocalDateTime timestamp;
    private String errorCode;
    
    /**
     * Crée une réponse de succès avec un message traduit.
     */
    public static <T> ApiResponse<T> success(TranslationService translationService, String messageCode, T data) {
        ApiResponse<T> response = new ApiResponse<>();
        response.setSuccess(true);
        response.setMessage(translationService.translate(messageCode));
        response.setData(data);
        response.setTimestamp(LocalDateTime.now());
        return response;
    }
    
    /**
     * Crée une réponse de succès simple.
     */
    public static <T> ApiResponse<T> success(String message, T data) {
        ApiResponse<T> response = new ApiResponse<>();
        response.setSuccess(true);
        response.setMessage(message);
        response.setData(data);
        response.setTimestamp(LocalDateTime.now());
        return response;
    }
    
    /**
     * Crée une réponse d'erreur avec un message traduit.
     */
    public static <T> ApiResponse<T> error(TranslationService translationService, String messageCode, String errorCode) {
        ApiResponse<T> response = new ApiResponse<>();
        response.setSuccess(false);
        response.setMessage(translationService.translate(messageCode));
        response.setTimestamp(LocalDateTime.now());
        response.setErrorCode(errorCode);
        return response;
    }
    
    /**
     * Crée une réponse d'erreur simple.
     */
    public static <T> ApiResponse<T> error(String message, String errorCode) {
        ApiResponse<T> response = new ApiResponse<>();
        response.setSuccess(false);
        response.setMessage(message);
        response.setTimestamp(LocalDateTime.now());
        response.setErrorCode(errorCode);
        return response;
    }
    
    /**
     * Crée une réponse d'erreur avec message traduit et paramètres.
     */
    public static <T> ApiResponse<T> errorWithParams(
            TranslationService translationService, 
            String messageCode, 
            Object[] params,
            String errorCode) {
        ApiResponse<T> response = new ApiResponse<>();
        response.setSuccess(false);
        response.setMessage(translationService.translate(messageCode, params));
        response.setTimestamp(LocalDateTime.now());
        response.setErrorCode(errorCode);
        return response;
    }
}
