package com.promptpack.admin;

import com.promptpack.notification.NotificationService;
import com.promptpack.order.OrderService;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.PackService;
import com.promptpack.pack.dto.PackStats;
import com.promptpack.user.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Contrôleur pour le tableau de bord admin.
 * Fournit les statistiques globales du site.
 */
@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final PackService packService;
    private final OrderService orderService;
    private final UserService userService;
    private final NotificationService notificationService;

    public AdminDashboardController(
            PackService packService,
            OrderService orderService,
            UserService userService,
            NotificationService notificationService) {
        this.packService = packService;
        this.orderService = orderService;
        this.userService = userService;
        this.notificationService = notificationService;
    }

    /**
     * Récupère les statistiques globales du dashboard
     */
    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();
        
        // Stats packs
        stats.put("totalPacks", packService.getAllPackStats().size());
        
        // Stats ventes
        stats.put("totalRevenue", orderService.getTotalRevenue());
        stats.put("totalOrders", orderService.countAll());
        stats.put("paidOrders", orderService.countByStatus(OrderStatus.PAID));
        stats.put("pendingOrders", orderService.countByStatus(OrderStatus.PENDING));
        
        // Stats utilisateurs
        stats.put("totalUsers", userService.count());
        stats.put("totalAdmins", userService.countAdmins());
        
        // Top packs
        stats.put("topSellingPacks", packService.getTopSellingPacks(5));
        stats.put("topRevenuePacks", packService.getTopRevenuePacks(5));
        stats.put("topRatedPacks", packService.getTopRatedPacks(5));
        
        // Stats récentes
        stats.put("recentOrders", orderService.getRecentOrders(5));
        
        return ResponseEntity.ok(stats);
    }

    /**
     * Récupère les statistiques des packs
     */
    @GetMapping("/packs/stats")
    public ResponseEntity<List<PackStats>> getPackStats() {
        return ResponseEntity.ok(packService.getAllPackStats());
    }

    /**
     * Récupère les statistiques des commandes par statut
     */
    @GetMapping("/orders/by-status")
    public ResponseEntity<Map<String, Long>> getOrdersByStatus() {
        Map<String, Long> result = new HashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            result.put(status.name(), orderService.countByStatus(status));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère les statistiques financières
     */
    @GetMapping("/financial")
    public ResponseEntity<Map<String, BigDecimal>> getFinancialStats() {
        Map<String, BigDecimal> result = new HashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            result.put(status.name(), orderService.getRevenueByStatus(status));
        }
        result.put("total", orderService.getTotalRevenue());
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère le nombre de notifications non lues pour l'admin
     * (Pour l'instant, retourne 0 - à implémenter quand admin a des notifications)
     */
    @GetMapping("/notifications/count")
    public ResponseEntity<Long> getAdminNotificationCount() {
        // TODO: Implémenter quand l'admin pourra recevoir des notifications
        return ResponseEntity.ok(0L);
    }
}
