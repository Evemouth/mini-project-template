package com.promptpack.auth;

import com.promptpack.auth.dto.AuthResponse;
import com.promptpack.auth.dto.LoginRequest;
import com.promptpack.auth.dto.RegisterRequest;
import com.promptpack.config.locale.TranslationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final TranslationService translationService;

    public AuthController(AuthService authService, TranslationService translationService) {
        this.authService = authService;
        this.translationService = translationService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        try {
            AuthResponse response = authService.register(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            String errorMessage = e.getMessage();
            if (errorMessage.contains("email")) {
                return ResponseEntity.badRequest().body(
                    translationService.translate("auth.error.email_exists")
                );
            } else if (errorMessage.contains("username")) {
                return ResponseEntity.badRequest().body(
                    translationService.translate("auth.error.username_exists")
                );
            }
            return ResponseEntity.internalServerError().body(
                translationService.translate("api.error.unknown")
            );
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            AuthResponse response = authService.login(request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                translationService.translate("auth.error.invalid_credentials")
            );
        }
    }

    /**
     * Gestion des exceptions pour retourner des messages traduits
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public String handleException(Exception e) {
        return translationService.translate("api.error.unknown");
    }
}
