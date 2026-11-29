package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.signalement.CreerSignalementRequest;
import com.ensiad.campusmarket.dto.signalement.SignalementResponse;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

@Service
public class SignalementService {

    private final SignalementRepository signalementRepository;
    private final AnnonceRepository annonceRepository;
    private final EtudiantRepository etudiantRepository;

    public SignalementService(
            SignalementRepository signalementRepository,
            AnnonceRepository annonceRepository,
            EtudiantRepository etudiantRepository) {
        this.signalementRepository = signalementRepository;
        this.annonceRepository = annonceRepository;
        this.etudiantRepository = etudiantRepository;
    }

    @Transactional
    public SignalementResponse signalerAnnonce(Long annonceId, Long auteurId, CreerSignalementRequest request) {
        Annonce annonce = annonceRepository.findWithDetailsById(annonceId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "ANNONCE_INTROUVABLE",
                        "Annonce introuvable."
                ));

        if (annonce.getStatutModeration() != StatutModeration.VALIDEE || annonce.getVendeur().isBanni()) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND,
                    "ANNONCE_INTROUVABLE",
                    "Annonce introuvable."
            );
        }

        if (Objects.equals(annonce.getVendeur().getId(), auteurId)) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "AUTO_SIGNALEMENT_INTERDIT",
                    "Vous ne pouvez pas signaler votre propre annonce."
            );
        }

        if (signalementRepository.existsByAuteurIdAndAnnonceId(auteurId, annonceId)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "SIGNALEMENT_DEJA_EXISTANT",
                    "Vous avez déjà signalé cette annonce."
            );
        }

        Etudiant auteur = etudiantRepository.findById(auteurId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.FORBIDDEN,
                        "FORBIDDEN",
                        "Seul un étudiant peut signaler une annonce."
                ));

        Signalement signalement = new Signalement();
        signalement.setMotif(request.motif());
        signalement.setStatut(StatutSignalement.OUVERT);
        signalement.setAuteur(auteur);
        signalement.setAnnonce(annonce);

        Signalement saved = signalementRepository.saveAndFlush(signalement);
        return SignalementResponse.from(saved);
    }
}
