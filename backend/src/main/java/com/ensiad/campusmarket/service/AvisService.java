package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Avis;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.avis.AvisRequest;
import com.ensiad.campusmarket.dto.avis.AvisResponse;
import com.ensiad.campusmarket.dto.avis.AvisSummaryResponse;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.AvisRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class AvisService {

    private final AvisRepository avisRepository;
    private final AnnonceRepository annonceRepository;
    private final EtudiantRepository etudiantRepository;
    private final ReservationRepository reservationRepository;

    public AvisService(
            AvisRepository avisRepository,
            AnnonceRepository annonceRepository,
            EtudiantRepository etudiantRepository,
            ReservationRepository reservationRepository) {
        this.avisRepository = avisRepository;
        this.annonceRepository = annonceRepository;
        this.etudiantRepository = etudiantRepository;
        this.reservationRepository = reservationRepository;
    }

    @Transactional(readOnly = true)
    public AvisSummaryResponse getAvisAnnonce(Long annonceId, Integer noteFiltre, String tri) {
        Annonce annonce = annonceRepository.findWithDetailsById(annonceId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "ANNONCE_INTROUVABLE",
                        "Annonce introuvable."
                ));

        Sort sort = resolveSort(tri);
        List<Avis> filtered = (noteFiltre != null && noteFiltre >= 1 && noteFiltre <= 5)
                ? avisRepository.findByAnnonceIdAndNote(annonceId, noteFiltre, sort)
                : avisRepository.findByAnnonceId(annonceId, sort);

        Map<Integer, Long> distribution = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            distribution.put(star, 0L);
        }

        long totalAvis = 0;
        long sumNotes = 0;
        for (Object[] row : avisRepository.countDistributionByAnnonceId(annonceId)) {
            int star = ((Number) row[0]).intValue();
            long count = ((Number) row[1]).longValue();
            distribution.put(star, count);
            totalAvis += count;
            sumNotes += (long) star * count;
        }

        double moyenne = totalAvis > 0 ? Math.round(((double) sumNotes / totalAvis) * 10.0) / 10.0 : 0.0;

        double vendeurMoyenne = 0.0;
        long vendeurTotal = 0;
        List<Object[]> vendeurStats = avisRepository.aggregateByVendeurId(annonce.getVendeur().getId());
        if (!vendeurStats.isEmpty()) {
            Object[] row = vendeurStats.get(0);
            vendeurMoyenne = Math.round(((Number) row[0]).doubleValue() * 10.0) / 10.0;
            vendeurTotal = ((Number) row[1]).longValue();
        }

        return new AvisSummaryResponse(
                moyenne,
                totalAvis,
                distribution,
                vendeurMoyenne,
                vendeurTotal,
                filtered.stream().map(AvisResponse::from).toList()
        );
    }

    @Transactional
    public AvisResponse creerAvis(Long annonceId, Long auteurId, AvisRequest request) {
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
                    "AUTO_AVIS_INTERDIT",
                    "Vous ne pouvez pas évaluer votre propre annonce."
            );
        }

        if (avisRepository.existsByAuteurIdAndAnnonceId(auteurId, annonceId)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "AVIS_DEJA_EXISTANT",
                    "Vous avez déjà publié un avis pour cette annonce."
            );
        }

        Etudiant auteur = etudiantRepository.findById(auteurId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.FORBIDDEN,
                        "FORBIDDEN",
                        "Seul un étudiant peut publier un avis."
                ));

        boolean achatVerifie = annonce.getEtat() == EtatAnnonce.VENDUE
                && reservationRepository.existsByAnnonceIdAndEtudiantId(annonceId, auteurId);

        Avis avis = new Avis();
        avis.setNote(request.note());
        avis.setCommentaire(request.commentaire().trim());
        avis.setAchatVerifie(achatVerifie);
        avis.setAuteur(auteur);
        avis.setAnnonce(annonce);
        avis.setVendeur(annonce.getVendeur());

        Avis saved = avisRepository.saveAndFlush(avis);
        return AvisResponse.from(saved);
    }

    @Transactional
    public AvisResponse modifierAvis(Long avisId, Long auteurId, AvisRequest request) {
        Avis avis = avisRepository.findWithDetailsById(avisId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "AVIS_INTROUVABLE",
                        "Avis introuvable."
                ));

        if (!Objects.equals(avis.getAuteur().getId(), auteurId)) {
            throw new BusinessException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    "Vous ne pouvez modifier que votre propre avis."
            );
        }

        avis.setNote(request.note());
        avis.setCommentaire(request.commentaire().trim());
        avis.setDateModification(Instant.now());

        Avis saved = avisRepository.saveAndFlush(avis);
        return AvisResponse.from(saved);
    }

    @Transactional
    public void supprimerAvis(Long avisId, Long auteurId) {
        Avis avis = avisRepository.findWithDetailsById(avisId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "AVIS_INTROUVABLE",
                        "Avis introuvable."
                ));

        if (!Objects.equals(avis.getAuteur().getId(), auteurId)) {
            throw new BusinessException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    "Vous ne pouvez supprimer que votre propre avis."
            );
        }

        avisRepository.delete(avis);
    }

    @Transactional
    public void supprimerAvisAdmin(Long avisId) {
        Avis avis = avisRepository.findWithDetailsById(avisId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "AVIS_INTROUVABLE",
                        "Avis introuvable."
                ));
        avisRepository.delete(avis);
    }

    private Sort resolveSort(String tri) {
        if ("NOTE_DESC".equalsIgnoreCase(tri)) {
            return Sort.by(Sort.Order.desc("note"), Sort.Order.desc("dateCreation"));
        }
        if ("NOTE_ASC".equalsIgnoreCase(tri)) {
            return Sort.by(Sort.Order.asc("note"), Sort.Order.desc("dateCreation"));
        }
        return Sort.by(Sort.Order.desc("dateCreation"), Sort.Order.desc("id"));
    }
}
