package com.promptpack.admin;

import com.promptpack.admin.dto.AdminStats;
import com.promptpack.admin.dto.AdminStats.TopPackStats;
import com.promptpack.admin.dto.TimeSeriesStats;
import com.promptpack.order.OrderRepository;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.PackRepository;
import com.promptpack.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service pour les statistiques admin.
 */
@Service
public class AdminStatsService {

    private final OrderRepository orderRepository;
    private final PackRepository packRepository;
    private final UserRepository userRepository;

    public AdminStatsService(
            OrderRepository orderRepository,
            PackRepository packRepository,
            UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.packRepository = packRepository;
        this.userRepository = userRepository;
    }

    /**
     * Récupère toutes les statistiques pour le dashboard.
     */
    @Transactional(readOnly = true)
    public AdminStats getDashboardStats() {
        long totalRevenue = orderRepository.countByStatus(OrderStatus.PAID);
        BigDecimal revenue = orderRepository.sumTotalByStatusPaid();
        long totalOrders = orderRepository.count();
        long totalUsers = userRepository.count();
        long totalPacks = packRepository.count();

        // Top 5 packs
        List<TopPackStats> topPacks = packRepository.findTop5ByPurchaseCount().stream()
                .map(arr -> new TopPackStats(
                        ((Number) arr[0]).longValue(),
                        (String) arr[1],
                        ((Number) arr[2]).longValue(),
                        BigDecimal.valueOf(((Number) arr[3]).doubleValue())
                ))
                .collect(Collectors.toList());

        return new AdminStats(
                revenue.longValue(),
                totalRevenue,
                totalUsers,
                totalPacks,
                Map.of(),
                Map.of(),
                topPacks
        );
    }

    /**
     * Récupère les statistiques de série temporelle.
     */
    @Transactional(readOnly = true)
    public TimeSeriesStats getTimeSeriesStats(String period) {
        Instant end = Instant.now();
        Instant start;
        
        switch (period) {
            case "7d":
                start = end.minus(7, java.time.temporal.ChronoUnit.DAYS);
                break;
            case "30d":
                start = end.minus(30, java.time.temporal.ChronoUnit.DAYS);
                break;
            case "12m":
                start = end.minus(12, java.time.temporal.ChronoUnit.MONTHS);
                break;
            default:
                start = end.minus(30, java.time.temporal.ChronoUnit.DAYS);
        }

        // Récupérer les données
        List<Object[]> revenueData = orderRepository.findRevenueByDate(start, end);
        List<Object[]> ordersData = orderRepository.findOrdersByDate(start, end);

        Map<String, BigDecimal> revenueByDate = new LinkedHashMap<>();
        for (Object[] arr : revenueData) {
            String date = ((java.sql.Date) arr[0]).toLocalDate().toString();
            BigDecimal revenue = (BigDecimal) arr[1];
            revenueByDate.put(date, revenue);
        }

        Map<String, Long> ordersByDate = new LinkedHashMap<>();
        for (Object[] arr : ordersData) {
            String date = ((java.sql.Date) arr[0]).toLocalDate().toString();
            Long count = ((Number) arr[1]).longValue();
            ordersByDate.put(date, count);
        }

        return new TimeSeriesStats(revenueByDate, ordersByDate);
    }

    /**
     * Récupère les statistiques globales.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getGlobalStats() {
        Map<String, Object> stats = new HashMap<>();
        
        // Chiffre d'affaires total (PAID seulement)
        BigDecimal totalRevenue = orderRepository.sumTotalByStatusPaid();
        stats.put("totalRevenue", totalRevenue);
        
        // Nombre total de commandes
        stats.put("totalOrders", orderRepository.count());
        
        // Nombre de commandes PAID
        stats.put("totalPaidOrders", orderRepository.countByStatus(OrderStatus.PAID));
        
        // Nombre total d'utilisateurs
        stats.put("totalUsers", userRepository.count());
        
        // Nombre total de packs
        stats.put("totalPacks", packRepository.count());
        
        return stats;
    }
}
