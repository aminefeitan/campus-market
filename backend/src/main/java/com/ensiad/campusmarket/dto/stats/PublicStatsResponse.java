package com.ensiad.campusmarket.dto.stats;

import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;

import java.util.List;

public record PublicStatsResponse(
        long annoncesDisponibles,
        long etudiantsInscrits,
        long articlesVendus,
        long nombreCategories,
        List<CategorieStatItem> repartitionParCategorie,
        List<AnnonceResponse> dernieresAnnonces
) {
}
