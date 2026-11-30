package com.promptpack.order;

import com.promptpack.order.dto.AdminOrderView;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminOrderService {

    private final OrderRepository orders;

    public AdminOrderService(OrderRepository orders) {
        this.orders = orders;
    }

    @Transactional(readOnly = true)
    public List<AdminOrderView> listAll() {
        return orders.findAll().stream()
                .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
                .map(AdminOrderView::from)
                .toList();
    }
}
