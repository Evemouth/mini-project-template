package com.promptpack.config.locale;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.util.HashMap;
import java.util.Map;

/**
 * Gestionnaire global des exceptions pour retourner des messages d'erreur traduits.
 */
@ControllerAdvice
public class GlobalExceptionHandler {

    private final TranslationService translationService;

    public GlobalExceptionHandler(TranslationService translationService) {
        this.translationService = translationService;
    }

    /**
     * Gère les exceptions de validation (validations des DTOs).
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error -> {
            String fieldName = error.getField();
            String errorMessage = translationService.translate("validation." + error.getCode(), error.getArguments());
            errors.put(fieldName, errorMessage);
        });
        
        String message = translationService.translate("api.error.validation");
        ApiResponse<Void> response = ApiResponse.error(message + ": " + errors, "VALIDATION_ERROR");
        return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
    }

    /**
     * Gère les exceptions 404 (Not Found).
     */
    @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotFoundException(Exception ex) {
        String message = translationService.translate("api.error.404");
        ApiResponse<Void> response = ApiResponse.error(message, "NOT_FOUND");
        return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
    }

    /**
     * Gère les exceptions 401 (Unauthorized).
     */
    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDeniedException(Exception ex) {
        String message = translationService.translate("api.error.401");
        ApiResponse<Void> response = ApiResponse.error(message, "UNAUTHORIZED");
        return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
    }

    /**
     * Gère les exceptions 403 (Forbidden).
     */
    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleForbiddenException(Exception ex) {
        String message = translationService.translate("api.error.403");
        ApiResponse<Void> response = ApiResponse.error(message, "FORBIDDEN");
        return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
    }

    /**
     * Gère toutes les autres exceptions.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneralException(Exception ex) {
        String message = translationService.translate("api.error.unknown");
        ApiResponse<Void> response = ApiResponse.error(message, "INTERNAL_ERROR");
        return new ResponseEntity<>(response, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    /**
     * Gère les IllegalArgumentException.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgumentException(IllegalArgumentException ex) {
        String message = translationService.translate("api.error.validation");
        ApiResponse<Void> response = ApiResponse.error(message + ": " + ex.getMessage(), "BAD_REQUEST");
        return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
    }

    /**
     * Gère les IllegalStateException.
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalStateException(IllegalStateException ex) {
        String message = translationService.translate("api.error.validation");
        ApiResponse<Void> response = ApiResponse.error(message + ": " + ex.getMessage(), "CONFLICT");
        return new ResponseEntity<>(response, HttpStatus.CONFLICT);
    }
}
