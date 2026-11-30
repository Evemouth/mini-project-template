package com.promptpack.user.dto;

import com.promptpack.user.Role;
import com.promptpack.user.User;

import java.time.Instant;

/**
 * DTO pour l'affichage des utilisateurs dans l'interface admin.
 */
public record UserAdminView(
        Long id,
        String email,
        Role role,
        Instant createdAt) {

    public static UserAdminView from(User user) {
        return new UserAdminView(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt());
    }
}
