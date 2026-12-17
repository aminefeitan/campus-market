package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Categorie;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Photo;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.annonce.AnnonceRequest;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.annonce.ChangerEtatRequest;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.AvisRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.ConsultationAnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.FavoriRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnnonceServiceTest {

    @Mock
    private AnnonceRepository annonceRepository;
    @Mock
    private CategorieRepository categorieRepository;
    @Mock
    private EtudiantRepository etudiantRepository;
    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private AvisRepository avisRepository;
    @Mock
    private FavoriRepository favoriRepository;
    @Mock
    private ConsultationAnnonceRepository consultationAnnonceRepository;
    @Mock
    private PhotoStorageService photoStorageService;

    @InjectMocks
    private AnnonceService annonceService;

    @Test
    void createAnnonce_shouldForceDisponibleAndEnAttente() {
        Etudiant vendeur = etudiant(1L);
        Categorie cat = categorie(2L, "Calculatrices");
        List<MultipartFile> photos = List.of(new MockMultipartFile("photos", "calc.png", "image/png", new byte[]{1}));

        when(etudiantRepository.findById(1L)).thenReturn(Optional.of(vendeur));
        when(categorieRepository.findById(2L)).thenReturn(Optional.of(cat));
        when(photoStorageService.storeAll(photos)).thenReturn(List.of("/photos/uuid-1.png"));
        when(annonceRepository.saveAndFlush(any(Annonce.class))).thenAnswer(inv -> {
            Annonce a = inv.getArgument(0);
            a.setId(100L);
            a.setDatePublication(Instant.now());
            a.setVersion(0L);
            return a;
        });

        AnnonceRequest req = new AnnonceRequest(
                "Casio fx-991EX",
                "Calculatrice scientifique en excellent état pour prépa et cycle ingénieur.",
                new BigDecimal("180.00"),
                2L,
                null
        );

        AnnonceResponse response = annonceService.createAnnonce(1L, req, photos);

        assertThat(response.etat()).isEqualTo(EtatAnnonce.DISPONIBLE);
        assertThat(response.statutModeration()).isEqualTo(StatutModeration.EN_ATTENTE);
        assertThat(response.vendeur().id()).isEqualTo(1L);
        assertThat(response.photos()).hasSize(1);
    }

    @Test
    void updateAnnonce_valideeShouldResetToEnAttente() {
        Annonce existing = annonce(50L, etudiant(1L), StatutModeration.VALIDEE, EtatAnnonce.DISPONIBLE, 0L);
        Categorie cat = categorie(1L, "Livres");

        when(annonceRepository.findWithDetailsById(50L)).thenReturn(Optional.of(existing));
        when(categorieRepository.findById(1L)).thenReturn(Optional.of(cat));
        when(annonceRepository.saveAndFlush(any(Annonce.class))).thenAnswer(inv -> inv.getArgument(0));

        AnnonceRequest req = new AnnonceRequest(
                "Livre Algorithmique Cormen",
                "Édition française complète, quelques annotations légères au crayon.",
                new BigDecimal("220.00"),
                1L,
                null
        );

        AnnonceResponse updated = annonceService.updateAnnonce(50L, 1L, req, null);

        assertThat(updated.statutModeration()).isEqualTo(StatutModeration.EN_ATTENTE);
    }

    @Test
    void changerEtat_shouldReturn403ForNonOwner_and409WhenVendue() {
        Annonce existing = annonce(50L, etudiant(1L), StatutModeration.VALIDEE, EtatAnnonce.VENDUE, 2L);
        when(annonceRepository.findWithDetailsById(50L)).thenReturn(Optional.of(existing));

        // Non-propriétaire -> 403
        assertThatThrownBy(() -> annonceService.changerEtat(50L, 999L, new ChangerEtatRequest(EtatAnnonce.RESERVEE, 2L, null)))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.FORBIDDEN));

        // VENDUE est final -> 409
        assertThatThrownBy(() -> annonceService.changerEtat(50L, 1L, new ChangerEtatRequest(EtatAnnonce.DISPONIBLE, 2L, null)))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void deleteAnnonce_shouldCleanupFilesOnDisk() {
        Annonce existing = annonce(77L, etudiant(1L), StatutModeration.EN_ATTENTE, EtatAnnonce.DISPONIBLE, 0L);
        Photo photo = new Photo();
        photo.setOrdre(1);
        photo.setUrl("/photos/uuid-77.jpg");
        existing.replacePhotos(List.of(photo));

        when(annonceRepository.findWithDetailsById(77L)).thenReturn(Optional.of(existing));

        annonceService.deleteAnnonce(77L, 1L);

        verify(reservationRepository).deleteByAnnonceId(77L);
        verify(annonceRepository).delete(existing);
        verify(photoStorageService).deleteUrls(List.of("/photos/uuid-77.jpg"));
    }

    private Etudiant etudiant(Long id) {
        Etudiant e = new Etudiant();
        e.setId(id);
        e.setNom("Étudiant " + id);
        e.setEmail("etudiant" + id + "@ensiad.ma");
        e.setTelephone("+21260000000" + id);
        e.setFiliere("GL");
        e.setAnneeScolaire("2A");
        return e;
    }

    private Categorie categorie(Long id, String libelle) {
        Categorie c = new Categorie();
        c.setId(id);
        c.setLibelle(libelle);
        return c;
    }

    private Annonce annonce(Long id, Etudiant vendeur, StatutModeration statut, EtatAnnonce etat, Long version) {
        Annonce a = new Annonce();
        a.setId(id);
        a.setTitre("Titre initial");
        a.setDescription("Description initiale suffisamment longue.");
        a.setPrix(new BigDecimal("100.00"));
        a.setVendeur(vendeur);
        a.setCategorie(categorie(1L, "Livres"));
        a.setStatutModeration(statut);
        a.setEtat(etat);
        a.setVersion(version);
        a.setDatePublication(Instant.now());
        return a;
    }
}
