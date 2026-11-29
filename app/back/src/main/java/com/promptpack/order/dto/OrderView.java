package com.promptpack.order.dto;

import com.promptpack.order.Order;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderView(
        Long id,
        String status,
        BigDecimal total,
        Instant createdAt,
        List<OrderItemView> items) {

    public static OrderView from(Order order) {
        return new OrderView(
                order.getId(),
                order.getStatus().name(),
                order.getTotal(),
                order.getCreatedAt(),
                order.getItems().stream().map(OrderItemView::from).toList());
    }
}
