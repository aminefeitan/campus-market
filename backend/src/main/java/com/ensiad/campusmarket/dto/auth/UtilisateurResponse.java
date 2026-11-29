package com.ensiad.campusmarket.dto.auth;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Utilisateur;

import java.time.Instant;

public record UtilisateurResponse(
        Long id,
        String nom,
        String email,
        String telephone,
        String role,
        Instant dateInscription,
        String filiere,
        String anneeScolaire
) {
    public static UtilisateurResponse from(Utilisateur utilisateur) {
        String filiere = null;
        String anneeScolaire = null;
        if (utilisateur instanceof Etudiant etudiant) {
            filiere = etudiant.getFiliere();
            anneeScolaire = etudiant.getAnneeScolaire();
        }
        return new UtilisateurResponse(
                utilisateur.getId(),
                utilisateur.getNom(),
                utilisateur.getEmail(),
                utilisateur.getTelephone(),
                utilisateur.getRole(),
                utilisateur.getDateInscription(),
                filiere,
                anneeScolaire
        );
    }
}
