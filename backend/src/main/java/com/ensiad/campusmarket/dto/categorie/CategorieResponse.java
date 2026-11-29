package com.ensiad.campusmarket.dto.categorie;

import com.ensiad.campusmarket.domain.entity.Categorie;

public record CategorieResponse(
        Long id,
        String libelle
) {
    public static CategorieResponse from(Categorie categorie) {
        return new CategorieResponse(categorie.getId(), categorie.getLibelle());
    }
}
