package com.ensiad.campusmarket.dto.annonce;

import com.ensiad.campusmarket.domain.entity.Etudiant;

public record VendeurResumeResponse(
        Long id,
        String nom,
        String email,
        String telephone,
        String filiere,
        String anneeScolaire
) {
    public static VendeurResumeResponse from(Etudiant etudiant) {
        return new VendeurResumeResponse(
                etudiant.getId(),
                etudiant.getNom(),
                etudiant.getEmail(),
                etudiant.getTelephone(),
                etudiant.getFiliere(),
                etudiant.getAnneeScolaire()
        );
    }
}
