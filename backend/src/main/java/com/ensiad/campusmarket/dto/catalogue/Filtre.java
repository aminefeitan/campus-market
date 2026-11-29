package com.ensiad.campusmarket.dto.catalogue;

import java.math.BigDecimal;

/**
 * Critères de recherche du catalogue (DTO non persisté).
 */
public record Filtre(
        String motCle,
        Long categorieId,
        BigDecimal prixMin,
        BigDecimal prixMax
) {
}
