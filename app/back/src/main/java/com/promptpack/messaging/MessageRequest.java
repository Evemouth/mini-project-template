package com.promptpack.messaging;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MessageRequest(
    /** destinataire par identifiant public (préféré) */
    Long recipientUserId,
    /**
     * ANCIENNE FORME, dépréciée : acceptée uniquement le temps de la migration — à retirer à l'étape M3.
     */
    String recipientEmail,
    @NotBlank
    @Size(max = 2000)
    String content
) {}
