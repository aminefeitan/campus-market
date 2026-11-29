package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Categorie;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.enums.DecisionModeration;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.auth.LoginRequest;
import com.ensiad.campusmarket.dto.moderation.DecisionModerationRequest;
import com.ensiad.campusmarket.dto.signalement.CreerSignalementRequest;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.fasterxml.jackson.databind.JsonNode;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ModerationControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SignalementRepository signalementRepository;

    @Autowired
    private AnnonceRepository annonceRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Etudiant vendeur;
    private Etudiant signaleur;
    private Annonce annonce;

    @BeforeEach
    void setUp() {
        signalementRepository.deleteAll();
        annonceRepository.deleteAll();
        etudiantRepository.deleteAll();

        vendeur = createEtudiant("Vendeur Suspect", "suspect.vendeur@ensiad.ma");
        signaleur = createEtudiant("Étudiant Vigilant", "vigilant@ensiad.ma");
        Categorie cat = categorieRepository.findAllByOrderByIdAsc().get(0);

        annonce = new Annonce();
        annonce.setTitre("Calculatrice suspecte");
        annonce.setDescription("Annonce servant aux tests de signalement et modération admin.");
        annonce.setPrix(new BigDecimal("199.00"));
        annonce.setEtat(EtatAnnonce.DISPONIBLE);
        annonce.setStatutModeration(StatutModeration.VALIDEE);
        annonce.setVendeur(vendeur);
        annonce.setCategorie(cat);
        annonce = annonceRepository.save(annonce);
    }

    @Test
    void signalementAndModerationBan_fullWorkflow() throws Exception {
        MockHttpSession vendeurSession = login("suspect.vendeur@ensiad.ma", "SecretPass1");
        MockHttpSession signaleurSession = login("vigilant@ensiad.ma", "SecretPass1");
        MockHttpSession adminSession = login("admin.test@ensiad.ma", "AdminTestPassword123!");

        // 1. Étudiant ne peut pas accéder aux routes admin -> 403
        mockMvc.perform(get("/api/admin/signalements").session(signaleurSession))
                .andExpect(status().isForbidden());

        // 2. Vendeur ne peut pas signaler sa propre annonce -> 400
        mockMvc.perform(post("/api/annonces/{id}/signalements", annonce.getId())
                        .session(vendeurSession)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreerSignalementRequest(MotifSignalement.AUTRE))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTO_SIGNALEMENT_INTERDIT"));

        // 3. Autre étudiant signale l'annonce -> 201
        MvcResult reportRes = mockMvc.perform(post("/api/annonces/{id}/signalements", annonce.getId())
                        .session(signaleurSession)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreerSignalementRequest(MotifSignalement.ARNAQUE))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.statut").value("OUVERT"))
                .andReturn();

        Long signalementId = objectMapper.readTree(reportRes.getResponse().getContentAsString()).get("id").asLong();

        // 4. Doublon de signalement -> 409
        mockMvc.perform(post("/api/annonces/{id}/signalements", annonce.getId())
                        .session(signaleurSession)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreerSignalementRequest(MotifSignalement.DOUBLON))))
                .andExpect(status().isConflict());

        // 5. Admin liste les signalements ouverts -> 200
        mockMvc.perform(get("/api/admin/signalements").param("statut", "OUVERT").session(adminSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].annonceId").value(annonce.getId()));

        // 6. Admin décide BANNIR -> transaction atomique
        mockMvc.perform(post("/api/admin/signalements/{id}/decision", signalementId)
                        .session(adminSession)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new DecisionModerationRequest(DecisionModeration.BANNIR))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statut").value("TRAITE"))
                .andExpect(jsonPath("$.annonceStatutModeration").value("REJETEE"))
                .andExpect(jsonPath("$.vendeurBanni").value(true));

        // 7. Annonce masquée du catalogue et du détail public
        MvcResult catRes = mockMvc.perform(get("/api/annonces"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode catNode = objectMapper.readTree(catRes.getResponse().getContentAsString());
        assertThat(catNode.get("totalElements").asLong()).isZero();

        mockMvc.perform(get("/api/annonces/{id}", annonce.getId()))
                .andExpect(status().isNotFound());

        // 8. Session active du vendeur banni immédiatement bloquée
        mockMvc.perform(get("/api/profil").session(vendeurSession))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("COMPTE_SUSPENDU"));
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
