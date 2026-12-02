package com.promptpack.messaging;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MessageRequest(
    /** destinataire par identifiant public (seule forme acceptée depuis M3) */
    @NotNull
    Long recipientUserId,
    @NotBlank
    @Size(max = 2000)
    String content
) {}
