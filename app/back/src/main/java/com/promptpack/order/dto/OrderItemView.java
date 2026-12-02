package com.promptpack.order.dto;

import com.promptpack.order.OrderItem;
import java.math.BigDecimal;

public record OrderItemView(
        Long id,
        String packSlug,
        String packName,
        BigDecimal prix,      // prix unitaire (snapshot)
        int quantity,         // quantité achetée
        BigDecimal subtotal   // prix × quantity
) {

    public static OrderItemView from(OrderItem item) {
        BigDecimal prix = item.getPrixSnapshot();
        return new OrderItemView(
                item.getId(),
                item.getPackSlugSnapshot(),
                item.getPackNameSnapshot(),
                prix,
                item.getQuantity(),
                prix.multiply(BigDecimal.valueOf(item.getQuantity())));
    }
}
