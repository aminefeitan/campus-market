package com.ensiad.campusmarket.dto.avis;

import com.ensiad.campusmarket.domain.entity.Avis;

import java.time.Instant;

public record AvisResponse(
        Long id,
        Integer note,
        String commentaire,
        boolean achatVerifie,
        Instant dateCreation,
        Instant dateModification,
        Long annonceId,
        Long auteurId,
        String auteurNom,
        String auteurFiliere
) {
    public static AvisResponse from(Avis avis) {
        return new AvisResponse(
                avis.getId(),
                avis.getNote(),
                avis.getCommentaire(),
                avis.isAchatVerifie(),
                avis.getDateCreation(),
                avis.getDateModification(),
                avis.getAnnonce().getId(),
                avis.getAuteur().getId(),
                avis.getAuteur().getNom(),
                avis.getAuteur().getFiliere()
        );
    }
}
