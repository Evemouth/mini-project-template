package com.promptpack.admin;

import com.promptpack.order.OrderService;
import com.promptpack.pack.PackService;
import com.promptpack.pack.dto.PackStats;
import com.promptpack.user.UserService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Contrôleur pour les statistiques avancées de l'admin.
 * Fournit des données pour les graphiques et analyses.
 */
@RestController
@RequestMapping("/api/admin/stats")
public class AdminStatsController {

    private final PackService packService;
    private final OrderService orderService;
    private final UserService userService;

    public AdminStatsController(
            PackService packService,
            OrderService orderService,
            UserService userService) {
        this.packService = packService;
        this.orderService = orderService;
        this.userService = userService;
    }

    /**
     * Récupère les ventes par jour (30 derniers jours)
     */
    @GetMapping("/sales/daily")
    public ResponseEntity<Map<String, BigDecimal>> getDailySales(@RequestParam(defaultValue = "30") int days) {
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(days);
        
        // TODO: Implémenter avec OrderRepository
        // Pour l'instant, retourne un exemple
        Map<String, BigDecimal> result = new LinkedHashMap<>();
        for (int i = 0; i < days; i++) {
            LocalDate date = startDate.plusDays(i);
            result.put(date.toString(), BigDecimal.valueOf(100 + (long) (Math.random() * 500)));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère les ventes par pack
     */
    @GetMapping("/sales/by-pack")
    public ResponseEntity<List<PackStats>> getSalesByPack() {
        return ResponseEntity.ok(packService.getAllPackStats());
    }

    /**
     * Récupère les ventes par période (mensuel)
     */
    @GetMapping("/sales/monthly")
    public ResponseEntity<Map<String, BigDecimal>> getMonthlySales(@RequestParam(defaultValue = "12") int months) {
        Map<String, BigDecimal> result = new LinkedHashMap<>();
        
        // TODO: Implémenter avec OrderRepository
        for (int i = 0; i < months; i++) {
            String monthKey = LocalDate.now().minusMonths(i).toString().substring(0, 7); // "2024-11"
            result.put(monthKey, BigDecimal.valueOf(1000 + (long) (Math.random() * 5000)));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère les statistiques par catégories de packs
     */
    @GetMapping("/packs/by-category")
    public ResponseEntity<Map<String, Long>> getPacksByCategory() {
        // TODO: Implémenter avec PackRepository
        Map<String, Long> result = new HashMap<>();
        result.put("IA", 15L);
        result.put("Développement", 25L);
        result.put("Design", 10L);
        result.put("Marketing", 8L);
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère le nombre d'utilisateurs par période
     */
    @GetMapping("/users/by-period")
    public ResponseEntity<Map<String, Long>> getUsersByPeriod(@RequestParam(defaultValue = "12") int months) {
        Map<String, Long> result = new LinkedHashMap<>();
        
        // TODO: Implémenter avec UserRepository
        long totalUsers = userService.count();
        for (int i = 0; i < months; i++) {
            String monthKey = LocalDate.now().minusMonths(i).toString().substring(0, 7);
            result.put(monthKey, totalUsers / months + (long) (Math.random() * 10));
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Récupère les statistiques de notes des packs
     */
    @GetMapping("/reviews/stats")
    public ResponseEntity<Map<String, Object>> getReviewStats() {
        Map<String, Object> result = new HashMap<>();
        
        List<PackStats> packStats = packService.getAllPackStats();
        
        // Calculer les stats de notes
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
     * Récupère les statistiques de commandes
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
