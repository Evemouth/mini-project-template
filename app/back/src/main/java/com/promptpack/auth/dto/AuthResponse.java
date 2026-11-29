package com.promptpack.auth.dto;

public record AuthResponse(String token, String email, String role) {
}
