package com.promptpack.messaging;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MessageRequest(
    @NotBlank
    @Size(max = 100)
    String recipientEmail,
    @NotBlank
    @Size(max = 2000)
    String content
) {}
