package com.promptpack.auth;

import com.promptpack.auth.dto.AuthResponse;
import com.promptpack.auth.dto.LoginRequest;
import com.promptpack.auth.dto.RegisterRequest;
import com.promptpack.config.locale.TranslationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.server.ResponseStatusException;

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
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    /**
     * Gestion des exceptions de validation
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String handleValidationException(MethodArgumentNotValidException e) {
        return translationService.translate("api.error.validation");
    }

    /**
     * Gestion des exceptions ResponseStatusException (laisser Spring gérer le code HTTP)
     * mais avec message traduit
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<String> handleResponseStatusException(ResponseStatusException e) {
        String message = e.getReason();
        if (message != null && message.contains("Email") || message.contains("email")) {
            message = translationService.translate("auth.error.email_exists");
        } else if (message != null && message.contains("Identifiants") || message.contains("credentials")) {
            message = translationService.translate("auth.error.invalid_credentials");
        }
        return ResponseEntity.status(e.getStatusCode()).body(message);
    }

    /**
     * Gestion des exceptions générales
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public String handleException(Exception e) {
        return translationService.translate("api.error.unknown");
    }
}
