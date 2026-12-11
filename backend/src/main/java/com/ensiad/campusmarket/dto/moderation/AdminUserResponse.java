package com.ensiad.campusmarket.dto.moderation;

import com.ensiad.campusmarket.domain.entity.Etudiant;

import java.time.Instant;

public record AdminUserResponse(
        Long id,
        String nom,
        String email,
        String telephone,
        String filiere,
        String anneeScolaire,
        boolean banni,
        Instant dateInscription
) {
    public static AdminUserResponse from(Etudiant etudiant) {
        return new AdminUserResponse(
                etudiant.getId(),
                etudiant.getNom(),
                etudiant.getEmail(),
                etudiant.getTelephone(),
                etudiant.getFiliere(),
                etudiant.getAnneeScolaire(),
                etudiant.isBanni(),
                etudiant.getDateInscription()
        );
    }
}
