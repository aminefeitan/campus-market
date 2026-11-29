package com.ensiad.campusmarket.dto.stats;

import java.math.BigDecimal;

public record MonthlyStatItem(
        String mois,
        long count,
        BigDecimal montant
) {
}
