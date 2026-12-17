package com.ensiad.campusmarket.config;

import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.ensiad.campusmarket.service.PhotoStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class DemoDataInitializerIntegrationTest {

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @Autowired
    private AnnonceRepository annonceRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private SignalementRepository signalementRepository;

    @Autowired
    private PhotoStorageService photoStorageService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void run_shouldSeedRealisticDemoDatasetIdempotentlyWithReadablePngPhotos() {
        DemoDataInitializer initializer = new DemoDataInitializer(
                etudiantRepository,
                categorieRepository,
                annonceRepository,
                reservationRepository,
                signalementRepository,
                photoStorageService,
                passwordEncoder,
                "CampusDemo2026!"
        );

        initializer.run();

        assertThat(etudiantRepository.count()).isEqualTo(10);
        assertThat(annonceRepository.count()).isEqualTo(30);
        assertThat(reservationRepository.count()).isEqualTo(3);
        assertThat(signalementRepository.countByStatut(StatutSignalement.OUVERT)).isEqualTo(2);
        assertThat(signalementRepository.countByStatut(StatutSignalement.TRAITE)).isEqualTo(2);

        var firstAnnonce = annonceRepository.findAll().stream()
                .filter(a -> a.getEtat() == EtatAnnonce.DISPONIBLE)
                .findFirst()
                .orElseThrow();
        assertThat(firstAnnonce.getPhotos()).isNotEmpty();

        String photoUrl = firstAnnonce.getPhotos().get(0).getUrl();
        String filename = photoUrl.substring("/photos/".length());
        PhotoStorageService.LoadedPhoto loaded = photoStorageService.loadPhoto(filename);
        assertThat(loaded.resource().exists()).isTrue();

        // Idempotence : un second appel ne duplique aucune donnée
        initializer.run();
        assertThat(etudiantRepository.count()).isEqualTo(10);
        assertThat(annonceRepository.count()).isEqualTo(30);
    }
}
