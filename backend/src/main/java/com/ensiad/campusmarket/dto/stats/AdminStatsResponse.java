package com.ensiad.campusmarket.dto.stats;

import java.util.List;

public record AdminStatsResponse(
        long signalementsOuverts,
        long signalementsTraites,
        List<StatCountItem> annoncesParStatutModeration,
        long totalUtilisateurs,
        long utilisateursBannis,
        List<MonthlyStatItem> inscriptionsParMois,
        List<CategorieStatItem> topCategories,
        double delaiMoyenTraitementHeures
) {
}
