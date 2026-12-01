package com.promptpack.admin.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * DTO pour les statistiques admin du dashboard.
 */
public record AdminStats(
    // Totaux
    long totalRevenue,
    long totalOrders,
    long totalUsers,
    long totalPacks,
    
    // Série temporelle
    Map<String, BigDecimal> revenueByDate,
    Map<String, Long> ordersByDate,
    
    // Top packs
    List<TopPackStats> topPacks
) {
    public record TopPackStats(
        Long packId,
        String packName,
        long purchaseCount,
        BigDecimal totalRevenue
    ) {}
}
