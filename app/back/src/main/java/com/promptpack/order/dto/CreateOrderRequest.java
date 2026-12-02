package com.promptpack.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.util.List;

/**
 * Corps de POST /api/orders — deux formes acceptées (exactement une des deux) :
 * - ancienne : { "packSlugs": ["a", "b"] } (chaque slug = quantité 1)
 * - nouvelle : { "items": [ { "slug": "a", "quantity": 2 } ] }
 */
public record CreateOrderRequest(
        List<String> packSlugs,
        List<@Valid CartLine> items
) {
    /** Ancienne forme : chaque slug vaut quantité 1. */
    public static CreateOrderRequest ofSlugs(List<String> slugs) {
        return new CreateOrderRequest(slugs, null);
    }

    public record CartLine(
            @NotBlank String slug,
            @Min(1) @Max(10) int quantity
    ) {}
}
