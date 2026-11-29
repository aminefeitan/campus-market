package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Utilisateur;
import com.ensiad.campusmarket.dto.auth.UtilisateurResponse;
import com.ensiad.campusmarket.dto.error.FieldErrorDetail;
import com.ensiad.campusmarket.dto.profil.UpdateProfilRequest;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class ProfilService {

    private final UtilisateurRepository utilisateurRepository;

    public ProfilService(UtilisateurRepository utilisateurRepository) {
        this.utilisateurRepository = utilisateurRepository;
    }

    @Transactional(readOnly = true)
    public UtilisateurResponse getProfil(Long userId) {
        Utilisateur utilisateur = utilisateurRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "UTILISATEUR_INTROUVABLE",
                        "Utilisateur introuvable."
                ));
        return UtilisateurResponse.from(utilisateur);
    }

    @Transactional
    public UtilisateurResponse updateProfil(Long userId, UpdateProfilRequest request) {
        Utilisateur utilisateur = utilisateurRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "UTILISATEUR_INTROUVABLE",
                        "Utilisateur introuvable."
                ));

        utilisateur.setNom(request.nom().trim());
        utilisateur.setTelephone(request.telephone().trim());

        if (utilisateur instanceof Etudiant etudiant) {
            List<FieldErrorDetail> errors = new ArrayList<>();
            if (request.filiere() == null || request.filiere().isBlank()) {
                errors.add(new FieldErrorDetail("filiere", "La filière est obligatoire."));
            }
            if (request.anneeScolaire() == null || request.anneeScolaire().isBlank()) {
                errors.add(new FieldErrorDetail("anneeScolaire", "L'année scolaire est obligatoire."));
            }
            if (!errors.isEmpty()) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST,
                        "VALIDATION_ERROR",
                        "Les données saisies sont invalides.",
                        errors
                );
            }
            etudiant.setFiliere(request.filiere().trim());
            etudiant.setAnneeScolaire(request.anneeScolaire().trim());
        }

        Utilisateur saved = utilisateurRepository.save(utilisateur);
        return UtilisateurResponse.from(saved);
    }
}
