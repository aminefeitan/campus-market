package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Categorie;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Reservation;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.auth.LoginRequest;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StatsControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SignalementRepository signalementRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private AnnonceRepository annonceRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        signalementRepository.deleteAll();
        reservationRepository.deleteAll();
        annonceRepository.deleteAll();
        etudiantRepository.deleteAll();

        Etudiant vendeur = createEtudiant("Vendeur Stats", "vendeur.stats@ensiad.ma");
        Etudiant acheteur = createEtudiant("Acheteur Stats", "acheteur.stats@ensiad.ma");
        Categorie cat1 = categorieRepository.findAllByOrderByIdAsc().get(0);

        Annonce dispo = new Annonce();
        dispo.setTitre("Manuel Génie Logiciel");
        dispo.setDescription("Livre de référence en génie logiciel et architecture logicielle.");
        dispo.setPrix(new BigDecimal("120.00"));
        dispo.setEtat(EtatAnnonce.DISPONIBLE);
        dispo.setStatutModeration(StatutModeration.VALIDEE);
        dispo.setVendeur(vendeur);
        dispo.setCategorie(cat1);
        dispo = annonceRepository.save(dispo);

        Annonce reservee = new Annonce();
        reservee.setTitre("Calculatrice TI-83");
        reservee.setDescription("Calculatrice graphique en très bon état avec câble USB.");
        reservee.setPrix(new BigDecimal("250.00"));
        reservee.setEtat(EtatAnnonce.RESERVEE);
        reservee.setStatutModeration(StatutModeration.VALIDEE);
        reservee.setVendeur(vendeur);
        reservee.setCategorie(cat1);
        reservee = annonceRepository.save(reservee);

        Reservation res = new Reservation();
        res.setAnnonce(reservee);
        res.setEtudiant(acheteur);
        reservationRepository.save(res);

        Annonce vendue = new Annonce();
        vendue.setTitre("Sac ordinateur 15 pouces");
        vendue.setDescription("Sac à dos renforcé pour ordinateur portable 15 pouces.");
        vendue.setPrix(new BigDecimal("180.00"));
        vendue.setEtat(EtatAnnonce.VENDUE);
        vendue.setStatutModeration(StatutModeration.VALIDEE);
        vendue.setDateVente(Instant.now());
        vendue.setVendeur(vendeur);
        vendue.setCategorie(cat1);
        annonceRepository.save(vendue);

        Signalement sig = new Signalement();
        sig.setAnnonce(dispo);
        sig.setAuteur(acheteur);
        sig.setMotif(MotifSignalement.AUTRE);
        sig.setStatut(StatutSignalement.TRAITE);
        sig.setDateSignalement(Instant.now().minus(2, ChronoUnit.HOURS));
        sig.setDateTraitement(Instant.now());
        signalementRepository.save(sig);
    }

    @Test
    void statsEndpoints_shouldReturnAggregatedMetricsAndEnforceSecurity() throws Exception {
        // 1. /api/stats/public accessible anonymement
        mockMvc.perform(get("/api/stats/public"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.annoncesDisponibles").value(1))
                .andExpect(jsonPath("$.etudiantsInscrits").value(2))
                .andExpect(jsonPath("$.articlesVendus").value(1))
                .andExpect(jsonPath("$.nombreCategories").value(7))
                .andExpect(jsonPath("$.repartitionParCategorie.length()").value(7))
                .andExpect(jsonPath("$.dernieresAnnonces.length()").value(1));

        // 2. Routes privées refusent l'accès anonyme -> 401
        mockMvc.perform(get("/api/stats/acheteur")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/stats/vendeur")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/stats/admin")).andExpect(status().isUnauthorized());

        MockHttpSession acheteurSession = login("acheteur.stats@ensiad.ma", "SecretPass1");
        MockHttpSession vendeurSession = login("vendeur.stats@ensiad.ma", "SecretPass1");
        MockHttpSession adminSession = login("admin.test@ensiad.ma", "AdminTestPassword123!");

        // 3. /api/stats/acheteur
        mockMvc.perform(get("/api/stats/acheteur").session(acheteurSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reservationsEnCours").value(1))
                .andExpect(jsonPath("$.signalementsEmis").value(1))
                .andExpect(jsonPath("$.nouveautes7Jours").value(1));

        // 4. /api/stats/vendeur
        mockMvc.perform(get("/api/stats/vendeur").session(vendeurSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAnnonces").value(3))
                .andExpect(jsonPath("$.chiffreAffairesTotal").value(180.0))
                .andExpect(jsonPath("$.ventesParMois.length()").value(6));

        // 5. Étudiant bloqué sur /api/stats/admin -> 403
        mockMvc.perform(get("/api/stats/admin").session(acheteurSession))
                .andExpect(status().isForbidden());

        // 6. /api/stats/admin accessible à l'admin
        mockMvc.perform(get("/api/stats/admin").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.signalementsOuverts").value(0))
                .andExpect(jsonPath("$.signalementsTraites").value(1))
                .andExpect(jsonPath("$.inscriptionsParMois.length()").value(6))
                .andExpect(jsonPath("$.topCategories.length()").value(1));
    }

    private Etudiant createEtudiant(String nom, String email) {
        Etudiant e = new Etudiant();
        e.setNom(nom);
        e.setEmail(email);
        e.setMotDePasse(passwordEncoder.encode("SecretPass1"));
        e.setTelephone("+212611223344");
        e.setFiliere("GL");
        e.setAnneeScolaire("2A");
        return etudiantRepository.save(e);
    }

    private MockHttpSession login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }
}
