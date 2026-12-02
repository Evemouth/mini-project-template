package com.promptpack.messaging;

/**
 * Une conversation de l'utilisateur connecté avec un autre utilisateur.
 * N'expose JAMAIS d'email : uniquement l'id public et le nom affiché.
 */
public record ConversationView(
        Long otherUserId,
        String otherUserName,
        String lastMessagePreview,
        String lastMessageAt,
        long unreadCount,
        boolean blocked
) {}
