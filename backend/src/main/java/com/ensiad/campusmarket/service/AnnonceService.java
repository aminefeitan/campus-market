package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Categorie;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Photo;
import com.ensiad.campusmarket.domain.entity.Reservation;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.EtatProduit;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.annonce.AnnonceRequest;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.annonce.ChangerEtatRequest;
import com.ensiad.campusmarket.dto.error.FieldErrorDetail;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.AvisRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.ConsultationAnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.FavoriRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class AnnonceService {

    private final AnnonceRepository annonceRepository;
    private final CategorieRepository categorieRepository;
    private final EtudiantRepository etudiantRepository;
    private final ReservationRepository reservationRepository;
    private final AvisRepository avisRepository;
    private final FavoriRepository favoriRepository;
    private final ConsultationAnnonceRepository consultationAnnonceRepository;
    private final PhotoStorageService photoStorageService;

    public AnnonceService(
            AnnonceRepository annonceRepository,
            CategorieRepository categorieRepository,
            EtudiantRepository etudiantRepository,
            ReservationRepository reservationRepository,
            AvisRepository avisRepository,
            FavoriRepository favoriRepository,
            ConsultationAnnonceRepository consultationAnnonceRepository,
            PhotoStorageService photoStorageService) {
        this.annonceRepository = annonceRepository;
        this.categorieRepository = categorieRepository;
        this.etudiantRepository = etudiantRepository;
        this.reservationRepository = reservationRepository;
        this.avisRepository = avisRepository;
        this.favoriRepository = favoriRepository;
        this.consultationAnnonceRepository = consultationAnnonceRepository;
        this.photoStorageService = photoStorageService;
    }

    @Transactional
    public AnnonceResponse createAnnonce(Long vendeurId, AnnonceRequest request, List<MultipartFile> photos) {
        Etudiant vendeur = etudiantRepository.findById(vendeurId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.FORBIDDEN,
                        "FORBIDDEN",
                        "Seul un étudiant peut publier une annonce."
                ));

        Categorie categorie = findCategorieOrThrow(request.categorieId());
        List<String> storedUrls = photoStorageService.storeAll(photos);

        try {
            Annonce annonce = new Annonce();
            annonce.setTitre(request.titre().trim());
            annonce.setDescription(request.description().trim());
            annonce.setPrix(request.prix());
            annonce.setEtat(EtatAnnonce.DISPONIBLE);
            annonce.setEtatProduit(request.etatProduit() != null ? request.etatProduit() : EtatProduit.BON_ETAT);
            annonce.setStatutModeration(StatutModeration.EN_ATTENTE);
            annonce.setVendeur(vendeur);
            annonce.setCategorie(categorie);
            annonce.replacePhotos(buildPhotos(storedUrls));

            Annonce saved = annonceRepository.saveAndFlush(annonce);
            return AnnonceResponse.from(saved);
        } catch (RuntimeException ex) {
            photoStorageService.deleteUrls(storedUrls);
            throw ex;
        }
    }

    @Transactional
    public AnnonceResponse updateAnnonce(
            Long annonceId,
            Long vendeurId,
            AnnonceRequest request,
            List<MultipartFile> newPhotos) {
        Annonce annonce = findAnnonceWithDetailsOrThrow(annonceId);
        verifyOwnership(annonce, vendeurId);

        if (annonce.getEtat() == EtatAnnonce.VENDUE) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "ANNONCE_DEJA_VENDUE",
                    "Une annonce vendue ne peut plus être modifiée."
            );
        }

        Categorie categorie = findCategorieOrThrow(request.categorieId());
        annonce.setTitre(request.titre().trim());
        annonce.setDescription(request.description().trim());
        annonce.setPrix(request.prix());
        if (request.etatProduit() != null) {
            annonce.setEtatProduit(request.etatProduit());
        }
        annonce.setCategorie(categorie);

        if (annonce.getStatutModeration() == StatutModeration.VALIDEE
                || annonce.getStatutModeration() == StatutModeration.REJETEE) {
            annonce.setStatutModeration(StatutModeration.EN_ATTENTE);
        }

        boolean replacePhotos = newPhotos != null && !newPhotos.isEmpty();
        List<String> oldUrls = List.of();
        List<String> newUrls = List.of();

        if (replacePhotos) {
            oldUrls = annonce.getPhotos().stream().map(Photo::getUrl).toList();
            newUrls = photoStorageService.storeAll(newPhotos);
            annonce.replacePhotos(buildPhotos(newUrls));
        }

        try {
            Annonce saved = annonceRepository.saveAndFlush(annonce);
            if (replacePhotos) {
                photoStorageService.deleteUrls(oldUrls);
            }
            return AnnonceResponse.from(saved);
        } catch (RuntimeException ex) {
            if (replacePhotos) {
                photoStorageService.deleteUrls(newUrls);
            }
            throw ex;
        }
    }

    @Transactional
    public void deleteAnnonce(Long annonceId, Long vendeurId) {
        Annonce annonce = findAnnonceWithDetailsOrThrow(annonceId);
        verifyOwnership(annonce, vendeurId);

        List<String> photoUrls = annonce.getPhotos().stream().map(Photo::getUrl).toList();
        consultationAnnonceRepository.deleteByAnnonceId(annonceId);
        favoriRepository.deleteByAnnonceId(annonceId);
        avisRepository.deleteByAnnonceId(annonceId);
        reservationRepository.deleteByAnnonceId(annonceId);
        annonceRepository.delete(annonce);
        annonceRepository.flush();

        photoStorageService.deleteUrls(photoUrls);
    }

    @Transactional(readOnly = true)
    public List<AnnonceResponse> listMesAnnonces(Long vendeurId, EtatAnnonce etat) {
        List<Annonce> annonces = (etat == null)
                ? annonceRepository.findByVendeurIdOrderByDatePublicationDesc(vendeurId)
                : annonceRepository.findByVendeurIdAndEtatOrderByDatePublicationDesc(vendeurId, etat);

        return annonces.stream().map(AnnonceResponse::from).toList();
    }

    @Transactional
    public AnnonceResponse changerEtat(Long annonceId, Long vendeurId, ChangerEtatRequest request) {
        Annonce annonce = findAnnonceWithDetailsOrThrow(annonceId);
        verifyOwnership(annonce, vendeurId);

        if (!Objects.equals(annonce.getVersion(), request.version())) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "CONFLIT_VERSION",
                    "L'annonce a été modifiée simultanément. Veuillez actualiser."
            );
        }

        EtatAnnonce actuel = annonce.getEtat();
        EtatAnnonce cible = request.nouvelEtat();

        if (actuel == EtatAnnonce.VENDUE) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "ANNONCE_DEJA_VENDUE",
                    "Une annonce vendue ne peut plus changer d'état."
            );
        }

        if (actuel == cible) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "TRANSITION_ETAT_INVALIDE",
                    "L'annonce est déjà dans cet état."
            );
        }

        boolean transitionValide = (actuel == EtatAnnonce.DISPONIBLE && (cible == EtatAnnonce.RESERVEE || cible == EtatAnnonce.VENDUE))
                || (actuel == EtatAnnonce.RESERVEE && (cible == EtatAnnonce.VENDUE || cible == EtatAnnonce.DISPONIBLE));

        if (!transitionValide) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "TRANSITION_ETAT_INVALIDE",
                    "Transition d'état non autorisée."
            );
        }

        if (cible == EtatAnnonce.RESERVEE && request.acheteurId() != null) {
            if (Objects.equals(request.acheteurId(), vendeurId)) {
                throw new BusinessException(
                        HttpStatus.BAD_REQUEST,
                        "ACHETEUR_INVALIDE",
                        "Le vendeur ne peut pas réserver sa propre annonce."
                );
            }
            Etudiant acheteur = etudiantRepository.findById(request.acheteurId())
                    .orElseThrow(() -> new BusinessException(
                            HttpStatus.NOT_FOUND,
                            "ACHETEUR_INTROUVABLE",
                            "Acheteur introuvable."
                    ));
            reservationRepository.deleteByAnnonceId(annonceId);
            Reservation reservation = new Reservation();
            reservation.setAnnonce(annonce);
            reservation.setEtudiant(acheteur);
            reservationRepository.save(reservation);
        } else if (cible == EtatAnnonce.DISPONIBLE) {
            reservationRepository.deleteByAnnonceId(annonceId);
        } else if (cible == EtatAnnonce.VENDUE) {
            annonce.setDateVente(Instant.now());
        }

        annonce.setEtat(cible);
        Annonce saved = annonceRepository.saveAndFlush(annonce);
        return AnnonceResponse.from(saved);
    }

    private Annonce findAnnonceWithDetailsOrThrow(Long annonceId) {
        return annonceRepository.findWithDetailsById(annonceId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "ANNONCE_INTROUVABLE",
                        "Annonce introuvable."
                ));
    }

    private Categorie findCategorieOrThrow(Long categorieId) {
        return categorieRepository.findById(categorieId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.BAD_REQUEST,
                        "CATEGORIE_INTROUVABLE",
                        "Catégorie invalide.",
                        List.of(new FieldErrorDetail("categorieId", "La catégorie sélectionnée n'existe pas."))
                ));
    }

    private void verifyOwnership(Annonce annonce, Long userId) {
        if (!Objects.equals(annonce.getVendeur().getId(), userId)) {
            throw new BusinessException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN",
                    "Seul le propriétaire de l'annonce peut effectuer cette action."
            );
        }
    }

    private List<Photo> buildPhotos(List<String> urls) {
        List<Photo> result = new ArrayList<>(urls.size());
        for (int i = 0; i < urls.size(); i++) {
            Photo photo = new Photo();
            photo.setOrdre(i + 1);
            photo.setUrl(urls.get(i));
            result.add(photo);
        }
        return result;
    }
}
