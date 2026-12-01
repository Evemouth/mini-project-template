package com.promptpack.admin;

import com.promptpack.admin.dto.AdminStats;
import com.promptpack.admin.dto.AdminStats.PreviousPeriod;
import com.promptpack.admin.dto.AdminStats.SeriesData;
import com.promptpack.admin.dto.AdminStats.TopPackStats;
import com.promptpack.admin.dto.TimeSeriesStats;
import com.promptpack.order.Order;
import com.promptpack.order.OrderRepository;
import com.promptpack.order.OrderStatus;
import com.promptpack.pack.PackRepository;
import com.promptpack.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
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
     * Récupère toutes les statistiques pour le dashboard avec période.
     */
    @Transactional(readOnly = true)
    public AdminStats getDashboardStats(String period) {
        Instant end = Instant.now();
        Instant start = calculateStartDate(period, end);
        Instant previousStart = calculatePreviousPeriodStart(period, end);
        Instant previousEnd = start;

        // Stats pour la période actuelle (PAID uniquement)
        BigDecimal revenue = orderRepository.sumTotalByStatusPaidAndPeriod(start, end);
        long totalOrders = orderRepository.countByStatusAndCreatedAtBetween(OrderStatus.PAID, start, end);
        long totalUsers = userRepository.count();
        long totalPacks = packRepository.count();

        // Previous period stats (PAID uniquement)
        BigDecimal previousRevenue = orderRepository.sumTotalByStatusPaidAndPeriod(previousStart, previousEnd);
        long previousOrders = orderRepository.countByStatusAndCreatedAtBetween(OrderStatus.PAID, previousStart, previousEnd);

        // Top 5 packs (PAID uniquement)
        List<TopPackStats> topPacks = packRepository.findTop5ByPurchaseCount().stream()
                .map(arr -> new TopPackStats(
                        ((Number) arr[0]).longValue(),
                        (String) arr[1],
                        ((Number) arr[2]).longValue(),
                        ((Number) arr[3]).longValue()
                ))
                .collect(Collectors.toList());

        // Series data - regroupement en Java
        List<Order> paidOrders = orderRepository.findByStatusAndCreatedAtBetween(OrderStatus.PAID, start, end);
        List<SeriesData> series = buildSeriesData(paidOrders, start, end, period);

        return new AdminStats(
                revenue.longValue(),
                totalOrders,
                totalUsers,
                totalPacks,
                new PreviousPeriod(previousRevenue.longValue(), previousOrders),
                series,
                topPacks
        );
    }

    private Instant calculateStartDate(String period, Instant end) {
        return switch (period) {
            case "7d" -> end.minus(7, ChronoUnit.DAYS);
            case "30d" -> end.minus(30, ChronoUnit.DAYS);
            case "12m" -> end.atZone(ZoneId.of("UTC")).minusMonths(12).toInstant();
            default -> end.minus(30, ChronoUnit.DAYS);
        };
    }

    private Instant calculatePreviousPeriodStart(String period, Instant end) {
        Instant start = calculateStartDate(period, end);
        return switch (period) {
            case "7d" -> start.minus(7, ChronoUnit.DAYS);
            case "30d" -> start.minus(30, ChronoUnit.DAYS);
            case "12m" -> start.atZone(ZoneId.of("UTC")).minusMonths(12).toInstant();
            default -> start.minus(30, ChronoUnit.DAYS);
        };
    }

    private List<SeriesData> buildSeriesData(List<Order> paidOrders, Instant start, Instant end, String period) {
        LocalDate startDate = start.atZone(ZoneId.of("UTC")).toLocalDate();
        LocalDate endDate = end.atZone(ZoneId.of("UTC")).toLocalDate();

        // Regrouper par date en Java
        Map<LocalDate, BigDecimal> revenueByDate = paidOrders.stream()
                .collect(Collectors.groupingBy(
                        o -> o.getCreatedAt().atZone(ZoneId.of("UTC")).toLocalDate(),
                        Collectors.reducing(BigDecimal.ZERO, Order::getTotal, BigDecimal::add)
                ));

        Map<LocalDate, Long> ordersByDate = paidOrders.stream()
                .collect(Collectors.groupingBy(
                        o -> o.getCreatedAt().atZone(ZoneId.of("UTC")).toLocalDate(),
                        Collectors.counting()
                ));

        // Pour 12m, regrouper aussi par YearMonth pour le series
        Map<YearMonth, BigDecimal> revenueByMonth = new HashMap<>();
        Map<YearMonth, Long> ordersByMonth = new HashMap<>();
        for (Order order : paidOrders) {
            YearMonth ym = YearMonth.from(order.getCreatedAt().atZone(ZoneId.of("UTC")).toLocalDate());
            revenueByMonth.merge(ym, order.getTotal(), BigDecimal::add);
            ordersByMonth.merge(ym, 1L, Long::sum);
        }

        List<SeriesData> series = new ArrayList<>();

        if (period.equals("12m")) {
            // Mensuel - utiliser YearMonth
            YearMonth currentYm = YearMonth.from(startDate);
            YearMonth endYm = YearMonth.from(endDate);
            while (!currentYm.isAfter(endYm)) {
                String label = currentYm.toString(); // Format yyyy-MM
                BigDecimal revenue = revenueByMonth.getOrDefault(currentYm, BigDecimal.ZERO);
                Long orders = ordersByMonth.getOrDefault(currentYm, 0L);
                series.add(new SeriesData(label, revenue.longValue(), orders));
                currentYm = currentYm.plusMonths(1);
            }
        } else {
            // Journalier (7d ou 30d)
            LocalDate current = startDate;
            while (!current.isAfter(endDate)) {
                String label = current.toString();
                BigDecimal revenue = revenueByDate.getOrDefault(current, BigDecimal.ZERO);
                Long orders = ordersByDate.getOrDefault(current, 0L);
                series.add(new SeriesData(label, revenue.longValue(), orders));
                current = current.plusDays(1);
            }
        }

        return series;
    }

    /**
     * Récupère les statistiques de série temporelle.
     */
    @Transactional(readOnly = true)
    public TimeSeriesStats getTimeSeriesStats(String period) {
        Instant end = Instant.now();
        Instant start = calculateStartDate(period, end);

        // Récupérer les commandes PAID
        List<Order> paidOrders = orderRepository.findByStatusAndCreatedAtBetween(OrderStatus.PAID, start, end);

        // Regrouper par date en Java
        Map<String, BigDecimal> revenueByDate = paidOrders.stream()
                .collect(Collectors.groupingBy(
                        o -> o.getCreatedAt().atZone(ZoneId.of("UTC")).toLocalDate().toString(),
                        Collectors.reducing(BigDecimal.ZERO, Order::getTotal, BigDecimal::add)
                ));

        Map<String, Long> ordersByDate = paidOrders.stream()
                .collect(Collectors.groupingBy(
                        o -> o.getCreatedAt().atZone(ZoneId.of("UTC")).toLocalDate().toString(),
                        Collectors.counting()
                ));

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
