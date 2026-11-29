package com.ensiad.campusmarket.dto.stats;

import java.math.BigDecimal;

public record CategorieStatItem(
        Long categorieId,
        String libelle,
        long nombreAnnonces,
        BigDecimal prixMoyen
) {
}
