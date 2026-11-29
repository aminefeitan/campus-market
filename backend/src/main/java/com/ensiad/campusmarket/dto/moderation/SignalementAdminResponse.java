package com.ensiad.campusmarket.dto.moderation;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;

import java.math.BigDecimal;
import java.time.Instant;

public record SignalementAdminResponse(
        Long id,
        MotifSignalement motif,
        StatutSignalement statut,
        Instant dateSignalement,
        Instant dateTraitement,
        Long auteurId,
        String auteurNom,
        String auteurEmail,
        Long annonceId,
        String annonceTitre,
        BigDecimal annoncePrix,
        EtatAnnonce annonceEtat,
        StatutModeration annonceStatutModeration,
        String categorieLibelle,
        String photoPrincipaleUrl,
        Long vendeurId,
        String vendeurNom,
        String vendeurEmail,
        boolean vendeurBanni
) {
    public static SignalementAdminResponse from(Signalement signalement) {
        Etudiant auteur = signalement.getAuteur();
        Annonce annonce = signalement.getAnnonce();
        Etudiant vendeur = annonce.getVendeur();
        String photoPrincipale = annonce.getPhotos().isEmpty() ? null : annonce.getPhotos().get(0).getUrl();

        return new SignalementAdminResponse(
                signalement.getId(),
                signalement.getMotif(),
                signalement.getStatut(),
                signalement.getDateSignalement(),
                signalement.getDateTraitement(),
                auteur.getId(),
                auteur.getNom(),
                auteur.getEmail(),
                annonce.getId(),
                annonce.getTitre(),
                annonce.getPrix(),
                annonce.getEtat(),
                annonce.getStatutModeration(),
                annonce.getCategorie().getLibelle(),
                photoPrincipale,
                vendeur.getId(),
                vendeur.getNom(),
                vendeur.getEmail(),
                vendeur.isBanni()
        );
    }
}
