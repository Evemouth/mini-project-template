package com.promptpack.messaging;

/**
 * Un message dans un fil de conversation. N'expose jamais d'email.
 */
public record MessageThreadView(
        Long id,
        Long senderId,
        String senderName,
        boolean fromMe,
        String content,
        boolean isRead,
        String createdAt
) {}
