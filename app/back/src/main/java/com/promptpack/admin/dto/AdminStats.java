package com.promptpack.admin.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO pour les statistiques admin du dashboard.
 */
public record AdminStats(
    long totalRevenue,
    long totalOrders,
    long totalUsers,
    long totalPacks,
    PreviousPeriod previousPeriod,
    List<SeriesData> series,
    List<TopPackStats> topPacks
) {
    public record PreviousPeriod(
        long revenue,
        long orders
    ) {}

    public record SeriesData(
        String label,
        long revenue,
        long orders
    ) {}

    public record TopPackStats(
        Long packId,
        String name,
        long salesCount,
        long revenue
    ) {}
}
