package com.ensiad.campusmarket.dto.annonce;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.EtatProduit;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.categorie.CategorieResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record AnnonceResponse(
        Long id,
        String titre,
        String description,
        BigDecimal prix,
        Instant datePublication,
        Instant dateVente,
        EtatAnnonce etat,
        EtatProduit etatProduit,
        StatutModeration statutModeration,
        long nombreVues,
        Long version,
        CategorieResponse categorie,
        VendeurResumeResponse vendeur,
        List<PhotoResponse> photos
) {
    public static AnnonceResponse from(Annonce annonce) {
        return new AnnonceResponse(
                annonce.getId(),
                annonce.getTitre(),
                annonce.getDescription(),
                annonce.getPrix(),
                annonce.getDatePublication(),
                annonce.getDateVente(),
                annonce.getEtat(),
                annonce.getEtatProduit(),
                annonce.getStatutModeration(),
                annonce.getNombreVues(),
                annonce.getVersion(),
                CategorieResponse.from(annonce.getCategorie()),
                VendeurResumeResponse.from(annonce.getVendeur()),
                annonce.getPhotos().stream().map(PhotoResponse::from).toList()
        );
    }
}
