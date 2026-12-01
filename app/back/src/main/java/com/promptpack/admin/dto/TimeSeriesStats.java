package com.promptpack.admin.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * DTO pour les statistiques de série temporelle.
 */
public record TimeSeriesStats(
    Map<String, BigDecimal> revenueByDate,
    Map<String, Long> ordersByDate
) {}
