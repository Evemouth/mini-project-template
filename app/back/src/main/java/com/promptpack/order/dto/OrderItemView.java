package com.promptpack.order.dto;

import com.promptpack.order.OrderItem;
import java.math.BigDecimal;

public record OrderItemView(Long id, String packSlug, String packName, BigDecimal prix) {

    public static OrderItemView from(OrderItem item) {
        return new OrderItemView(item.getId(), item.getPackSlugSnapshot(), item.getPackNameSnapshot(),
                item.getPrixSnapshot());
    }
}
