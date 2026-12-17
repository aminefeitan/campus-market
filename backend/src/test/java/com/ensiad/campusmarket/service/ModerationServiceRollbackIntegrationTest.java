package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Categorie;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.DecisionModeration;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;

@SpringBootTest
@ActiveProfiles("test")
class ModerationServiceRollbackIntegrationTest {

    @Autowired
    private ModerationService moderationService;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private AnnonceRepository annonceRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @SpyBean
    private SignalementRepository signalementRepository;

    private Long vendeurId;
    private Long annonceId;
    private Long signalementId;

    @BeforeEach
    void setUp() {
        signalementRepository.deleteAll();
        annonceRepository.deleteAll();
        etudiantRepository.deleteAll();

        Etudiant vendeur = new Etudiant();
        vendeur.setNom("Vendeur Rollback");
        vendeur.setEmail("rollback.vendeur@ensiad.ma");
        vendeur.setMotDePasse(passwordEncoder.encode("SecretPass1"));
        vendeur.setTelephone("+212611111111");
        vendeur.setFiliere("GL");
        vendeur.setAnneeScolaire("2A");
        vendeur.setBanni(false);
        vendeur = etudiantRepository.save(vendeur);
        vendeurId = vendeur.getId();

        Etudiant signaleur = new Etudiant();
        signaleur.setNom("Signaleur Rollback");
        signaleur.setEmail("rollback.signaleur@ensiad.ma");
        signaleur.setMotDePasse(passwordEncoder.encode("SecretPass1"));
        signaleur.setTelephone("+212622222222");
        signaleur.setFiliere("IA");
        signaleur.setAnneeScolaire("2A");
        signaleur = etudiantRepository.save(signaleur);

        Categorie cat = categorieRepository.findAllByOrderByIdAsc().get(0);

        Annonce annonce = new Annonce();
        annonce.setTitre("Annonce test rollback");
        annonce.setDescription("Description de test pour vérifier l'atomicité de la transaction.");
        annonce.setPrix(new BigDecimal("150.00"));
        annonce.setEtat(EtatAnnonce.DISPONIBLE);
        annonce.setStatutModeration(StatutModeration.VALIDEE);
        annonce.setVendeur(vendeur);
        annonce.setCategorie(cat);
        annonce = annonceRepository.save(annonce);
        annonceId = annonce.getId();

        Signalement signalement = new Signalement();
        signalement.setMotif(MotifSignalement.ARNAQUE);
        signalement.setStatut(StatutSignalement.OUVERT);
        signalement.setAuteur(signaleur);
        signalement.setAnnonce(annonce);
        signalement = signalementRepository.save(signalement);
        signalementId = signalement.getId();
    }

    @AfterEach
    void tearDown() {
        reset(signalementRepository);
    }

    @Test
    void deciderSurSignalement_bannirShouldRollbackAllEntitiesWhenFailureOccurs() {
        doThrow(new DataIntegrityViolationException("Échec simulé lors de la clôture des signalements"))
                .when(signalementRepository)
                .saveAll(anyList());

        assertThatThrownBy(() -> moderationService.deciderSurSignalement(signalementId, DecisionModeration.BANNIR))
                .isInstanceOf(DataIntegrityViolationException.class);

        reset(signalementRepository);

        Etudiant vendeurApres = etudiantRepository.findById(vendeurId).orElseThrow();
        Annonce annonceApres = annonceRepository.findById(annonceId).orElseThrow();
        Signalement signalementApres = signalementRepository.findById(signalementId).orElseThrow();

        assertThat(vendeurApres.isBanni()).isFalse();
        assertThat(annonceApres.getStatutModeration()).isEqualTo(StatutModeration.VALIDEE);
        assertThat(signalementApres.getStatut()).isEqualTo(StatutSignalement.OUVERT);
        assertThat(signalementApres.getDateTraitement()).isNull();
    }
}
