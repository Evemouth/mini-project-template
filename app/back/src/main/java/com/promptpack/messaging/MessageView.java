package com.promptpack.messaging;

public record MessageView(
    Long id,
    String senderEmail,
    String recipientEmail,
    String content,
    boolean isRead,
    String createdAt
) {}
