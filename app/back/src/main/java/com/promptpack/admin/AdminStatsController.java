package com.promptpack.admin;

import com.promptpack.admin.dto.AdminStats;
import com.promptpack.admin.dto.TimeSeriesStats;
import com.promptpack.order.OrderService;
import com.promptpack.pack.PackService;
import com.promptpack.pack.dto.PackStats;
import com.promptpack.user.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Contrôleur pour les statistiques avancées de l'admin.
 * Fournit des données pour les graphiques et analyses.
 */
@RestController
@RequestMapping("/api/admin/stats")
public class AdminStatsController {

    private static final Set<String> VALID_PERIODS = Set.of("7d", "30d", "12m");

    private final AdminStatsService adminStatsService;
    private final PackService packService;
    private final OrderService orderService;
    private final UserService userService;

    public AdminStatsController(
            AdminStatsService adminStatsService,
            PackService packService,
            OrderService orderService,
            UserService userService) {
        this.adminStatsService = adminStatsService;
        this.packService = packService;
        this.orderService = orderService;
        this.userService = userService;
    }

    /**
     * Récupère les statistiques du dashboard avec les données réelles.
     * period: 7d, 30d, 12m (valeur par défaut: 30d)
     * 
     * @param period Période pour les statistiques (7d, 30d, 12m)
     * @return Statistiques admin avec revenue, orders, users, packs, series et topPacks
     */
    @GetMapping
    public ResponseEntity<AdminStats> getDashboardStats(@RequestParam(defaultValue = "30d") String period) {
        // Valider le paramètre period
        if (!VALID_PERIODS.contains(period)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, 
                    "Invalid period. Must be one of: 7d, 30d, 12m");
        }
        
        AdminStats stats = adminStatsService.getDashboardStats(period);
        
        return ResponseEntity.ok(stats);
    }

    /**
     * Récupère les statistiques globales (version simplifiée pour compatibilité).
     */
    @GetMapping("/global")
    public ResponseEntity<Map<String, Object>> getGlobalStats() {
        return ResponseEntity.ok(adminStatsService.getGlobalStats());
    }

    /**
     * Récupère les ventes par jour (compatibilité avec l'ancien endpoint).
     */
    @GetMapping("/sales/daily")
    public ResponseEntity<Map<String, BigDecimal>> getDailySales(@RequestParam(defaultValue = "30") int days) {
        TimeSeriesStats stats = adminStatsService.getTimeSeriesStats(days + "d");
        return ResponseEntity.ok(stats.revenueByDate());
    }

    /**
     * Récupère les ventes par pack
     */
    @GetMapping("/sales/by-pack")
    public ResponseEntity<List<PackStats>> getSalesByPack() {
        return ResponseEntity.ok(packService.getAllPackStats());
    }

    /**
     * Récupère les ventes par période (mensuel) - compatibilité.
     */
    @GetMapping("/sales/monthly")
    public ResponseEntity<Map<String, BigDecimal>> getMonthlySales(@RequestParam(defaultValue = "12") int months) {
        TimeSeriesStats stats = adminStatsService.getTimeSeriesStats(months + "m");
        return ResponseEntity.ok(stats.revenueByDate());
    }

    /**
     * Récupère les statistiques de notes des packs
     */
    @GetMapping("/reviews/stats")
    public ResponseEntity<Map<String, Object>> getReviewStats() {
        Map<String, Object> result = new HashMap<>();
        
        List<PackStats> packStats = packService.getAllPackStats();
        
        double totalRating = packStats.stream()
                .mapToDouble(PackStats::averageRating)
                .sum();
        long totalReviews = packStats.stream()
                .mapToLong(PackStats::reviewCount)
                .sum();
        
        result.put("averageRating", totalReviews > 0 ? totalRating / packStats.size() : 0);
        result.put("totalReviews", totalReviews);
        result.put("totalRatedPacks", packStats.stream().filter(p -> p.reviewCount() > 0).count());
        
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère les statistiques de commandes - compatibilité.
     */
    @GetMapping("/orders/stats")
    public ResponseEntity<Map<String, Object>> getOrderStats() {
        Map<String, Object> result = new HashMap<>();
        
        result.put("totalOrders", orderService.countAll());
        result.put("totalRevenue", orderService.getTotalRevenue());
        result.put("averageOrderValue", 
            orderService.countAll() > 0 ? 
                orderService.getTotalRevenue().divide(BigDecimal.valueOf(orderService.countAll())) : 
                BigDecimal.ZERO);
        
        return ResponseEntity.ok(result);
    }
}
