package com.promptpack.user.dto;

import com.promptpack.user.Role;
import com.promptpack.user.User;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * DTO pour l'affichage des utilisateurs dans l'interface admin.
 */
public record UserAdminView(
        Long id,
        String email,
        Role role,
        Instant createdAt,
        long totalOrders,
        BigDecimal totalSpent) {

    public static UserAdminView from(User user) {
        return new UserAdminView(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt(),
                0L,
                BigDecimal.ZERO);
    }

    public static UserAdminView from(User user, long totalOrders, BigDecimal totalSpent) {
        return new UserAdminView(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt(),
                totalOrders,
                totalSpent);
    }
}
