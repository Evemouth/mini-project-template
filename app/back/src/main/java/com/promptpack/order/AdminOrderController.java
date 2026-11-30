package com.promptpack.order;

import com.promptpack.order.dto.AdminOrderView;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints admin pour la gestion des commandes (lecture seule).
 * Protégé par le rôle ADMIN via SecurityConfig (/api/admin/**).
 */
@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final AdminOrderService adminOrderService;

    public AdminOrderController(AdminOrderService adminOrderService) {
        this.adminOrderService = adminOrderService;
    }

    @GetMapping
    public List<AdminOrderView> listAll() {
        return adminOrderService.listAll();
    }
}
