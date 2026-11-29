package com.promptpack.pack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;

public record PackRequest(
        @NotBlank String name,
        @NotBlank @Pattern(regexp = "^[a-z0-9-]+$", message = "slug en minuscules, chiffres et tirets")
        String slug,
        @NotBlank String description,
        String extrait,
        @NotNull @PositiveOrZero BigDecimal prix,
        String tags,
        @NotBlank String contentPath,
        String version) {
}
