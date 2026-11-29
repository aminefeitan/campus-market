package com.ensiad.campusmarket.dto.stats;

import java.util.List;

public record AcheteurStatsResponse(
        long reservationsEnCours,
        long signalementsEmis,
        long nouveautes7Jours,
        List<CategorieStatItem> statsParCategorie
) {
}
