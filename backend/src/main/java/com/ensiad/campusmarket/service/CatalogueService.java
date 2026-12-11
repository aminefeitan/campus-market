package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.ConsultationAnnonce;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.catalogue.CataloguePageResponse;
import com.ensiad.campusmarket.dto.catalogue.Filtre;
import com.ensiad.campusmarket.dto.error.FieldErrorDetail;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.ConsultationAnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.specification.AnnonceSpecification;
import com.ensiad.campusmarket.security.CustomUserDetails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class CatalogueService {

    public static final int PAGE_SIZE = 12;
    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.desc("datePublication"),
            Sort.Order.desc("id")
    );

    private final AnnonceRepository annonceRepository;
    private final ConsultationAnnonceRepository consultationAnnonceRepository;
    private final EtudiantRepository etudiantRepository;

    public CatalogueService(
            AnnonceRepository annonceRepository,
            ConsultationAnnonceRepository consultationAnnonceRepository,
            EtudiantRepository etudiantRepository) {
        this.annonceRepository = annonceRepository;
        this.consultationAnnonceRepository = consultationAnnonceRepository;
        this.etudiantRepository = etudiantRepository;
    }

    @Transactional(readOnly = true)
    public CataloguePageResponse rechercher(Filtre filtre, int page) {
        validateFiltre(filtre);

        Specification<Annonce> spec = AnnonceSpecification.catalogueValideEtDisponible(filtre);
        int requestedPageIndex = page >= 1 ? page - 1 : 0;

        Pageable pageable = PageRequest.of(requestedPageIndex, PAGE_SIZE, DEFAULT_SORT);
        Page<Annonce> resultPage = annonceRepository.findAll(spec, pageable);

        // Page hors bornes -> repli automatique sur la page 1
        if (resultPage.getTotalPages() > 0 && requestedPageIndex >= resultPage.getTotalPages()) {
            requestedPageIndex = 0;
            pageable = PageRequest.of(0, PAGE_SIZE, DEFAULT_SORT);
            resultPage = annonceRepository.findAll(spec, pageable);
        }

        List<Long> ids = resultPage.getContent().stream().map(Annonce::getId).toList();
        List<AnnonceResponse> content = ids.isEmpty()
                ? List.of()
                : annonceRepository.findAllWithDetailsByIdIn(ids).stream()
                        .map(AnnonceResponse::from)
                        .toList();

        int currentPage = requestedPageIndex + 1;
        return new CataloguePageResponse(
                content,
                currentPage,
                PAGE_SIZE,
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                resultPage.isFirst(),
                resultPage.isLast()
        );
    }

    @Transactional
    public AnnonceResponse getDetailAnnonce(Long id, CustomUserDetails principal) {
        Annonce annonce = annonceRepository.findWithDetailsById(id)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "ANNONCE_INTROUVABLE",
                        "Annonce introuvable."
                ));

        boolean isAdmin = principal != null && "ADMIN".equals(principal.getRole());
        boolean isOwner = principal != null && Objects.equals(principal.getId(), annonce.getVendeur().getId());

        if (annonce.getVendeur().isBanni() && !isAdmin) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND,
                    "ANNONCE_INTROUVABLE",
                    "Annonce introuvable."
            );
        }

        if (annonce.getStatutModeration() != StatutModeration.VALIDEE && !isOwner && !isAdmin) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND,
                    "ANNONCE_INTROUVABLE",
                    "Annonce introuvable."
            );
        }

        if (annonce.getStatutModeration() == StatutModeration.VALIDEE && !annonce.getVendeur().isBanni() && !isOwner) {
            annonceRepository.incrementNombreVues(id);
            annonce.setNombreVues(annonce.getNombreVues() + 1);

            if (principal != null && "ETUDIANT".equals(principal.getRole())) {
                enregistrerConsultation(principal.getId(), annonce);
            }
        }

        return AnnonceResponse.from(annonce);
    }

    private void enregistrerConsultation(Long etudiantId, Annonce annonce) {
        ConsultationAnnonce consultation = consultationAnnonceRepository
                .findByEtudiantIdAndAnnonceId(etudiantId, annonce.getId())
                .orElse(null);

        if (consultation != null) {
            consultation.setDateConsultation(Instant.now());
            consultationAnnonceRepository.save(consultation);
        } else {
            Etudiant etudiant = etudiantRepository.findById(etudiantId).orElse(null);
            if (etudiant != null) {
                ConsultationAnnonce nouvelle = new ConsultationAnnonce();
                nouvelle.setEtudiant(etudiant);
                nouvelle.setAnnonce(annonce);
                nouvelle.setDateConsultation(Instant.now());
                consultationAnnonceRepository.save(nouvelle);
            }
        }
    }

    private void validateFiltre(Filtre filtre) {
        if (filtre == null) {
            return;
        }
        List<FieldErrorDetail> errors = new ArrayList<>();
        if (filtre.prixMin() != null && filtre.prixMin().compareTo(BigDecimal.ZERO) < 0) {
            errors.add(new FieldErrorDetail("prixMin", "Le prix minimum ne peut pas être négatif."));
        }
        if (filtre.prixMax() != null && filtre.prixMax().compareTo(BigDecimal.ZERO) < 0) {
            errors.add(new FieldErrorDetail("prixMax", "Le prix maximum ne peut pas être négatif."));
        }
        if (filtre.prixMin() != null && filtre.prixMax() != null
                && filtre.prixMin().compareTo(filtre.prixMax()) > 0) {
            errors.add(new FieldErrorDetail("prixMin", "Le prix minimum ne peut pas dépasser le prix maximum."));
        }

        if (!errors.isEmpty()) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "FILTRE_PRIX_INVALIDE",
                    "Les bornes de prix fournies sont invalides.",
                    errors
            );
        }
    }
}
