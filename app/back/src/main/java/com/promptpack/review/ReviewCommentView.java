package com.promptpack.review;

public record ReviewCommentView(
    Long id,
    String userEmail,
    String content,
    String createdAt
) {}
