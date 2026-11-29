package com.ensiad.campusmarket.dto.stats;

import java.math.BigDecimal;
import java.util.List;

public record VendeurStatsResponse(
        long totalAnnonces,
        List<StatCountItem> annoncesParEtat,
        List<StatCountItem> annoncesParStatutModeration,
        BigDecimal chiffreAffairesTotal,
        BigDecimal prixMoyen,
        double tauxVentePourcent,
        List<MonthlyStatItem> ventesParMois
) {
}
