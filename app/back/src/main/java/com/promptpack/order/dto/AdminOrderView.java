package com.promptpack.order.dto;

import com.promptpack.order.Order;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Vue admin d'une commande, incluant l'email de l'acheteur.
 */
public record AdminOrderView(
        Long id,
        String userEmail,
        String status,
        BigDecimal total,
        Instant createdAt,
        List<OrderItemView> items) {

    public static AdminOrderView from(Order order) {
        return new AdminOrderView(
                order.getId(),
                order.getUser().getEmail(),
                order.getStatus().name(),
                order.getTotal(),
                order.getCreatedAt(),
                order.getItems().stream().map(OrderItemView::from).toList());
    }
}
