package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.ConsultationAnnonce;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Favori;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.ConsultationAnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.FavoriRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FavoriService {

    private final FavoriRepository favoriRepository;
    private final ConsultationAnnonceRepository consultationAnnonceRepository;
    private final AnnonceRepository annonceRepository;
    private final EtudiantRepository etudiantRepository;

    public FavoriService(
            FavoriRepository favoriRepository,
            ConsultationAnnonceRepository consultationAnnonceRepository,
            AnnonceRepository annonceRepository,
            EtudiantRepository etudiantRepository) {
        this.favoriRepository = favoriRepository;
        this.consultationAnnonceRepository = consultationAnnonceRepository;
        this.annonceRepository = annonceRepository;
        this.etudiantRepository = etudiantRepository;
    }

    @Transactional(readOnly = true)
    public List<AnnonceResponse> listFavoris(Long etudiantId) {
        return favoriRepository.findByEtudiantIdOrderByDateAjoutDesc(etudiantId)
                .stream()
                .map(Favori::getAnnonce)
                .filter(a -> a.getStatutModeration() == StatutModeration.VALIDEE && !a.getVendeur().isBanni())
                .map(AnnonceResponse::from)
                .toList();
    }

    @Transactional
    public void ajouterFavori(Long etudiantId, Long annonceId) {
        if (favoriRepository.existsByEtudiantIdAndAnnonceId(etudiantId, annonceId)) {
            return;
        }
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
        Etudiant etudiant = etudiantRepository.findById(etudiantId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.FORBIDDEN,
                        "FORBIDDEN",
                        "Seul un étudiant peut enregistrer des favoris."
                ));

        Favori favori = new Favori();
        favori.setEtudiant(etudiant);
        favori.setAnnonce(annonce);
        favoriRepository.save(favori);
    }

    @Transactional
    public void retirerFavori(Long etudiantId, Long annonceId) {
        favoriRepository.deleteByEtudiantIdAndAnnonceId(etudiantId, annonceId);
    }

    @Transactional(readOnly = true)
    public List<AnnonceResponse> listConsultationsRecentes(Long etudiantId) {
        return consultationAnnonceRepository
                .findByEtudiantIdOrderByDateConsultationDesc(etudiantId, PageRequest.of(0, 8))
                .stream()
                .map(ConsultationAnnonce::getAnnonce)
                .filter(a -> a.getStatutModeration() == StatutModeration.VALIDEE && !a.getVendeur().isBanni())
                .map(AnnonceResponse::from)
                .toList();
    }
}
