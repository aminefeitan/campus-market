package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.dto.annonce.AnnonceRequest;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.annonce.ChangerEtatRequest;
import com.ensiad.campusmarket.dto.auth.LoginRequest;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AnnonceControllerIntegrationTest {

    private static final byte[] VALID_PNG = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00};

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AnnonceRepository annonceRepository;

    @Autowired
    private ReservationRepository reservationRepository;

    @Autowired
    private EtudiantRepository etudiantRepository;

    @Autowired
    private CategorieRepository categorieRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Etudiant vendeur;
    private Etudiant autreEtudiant;
    private Long categorieId;

    @BeforeEach
    void setUp() {
        reservationRepository.deleteAll();
        annonceRepository.deleteAll();
        etudiantRepository.deleteAll();

        vendeur = createEtudiant("Vendeur ENSIAD", "vendeur@ensiad.ma");
        autreEtudiant = createEtudiant("Autre ENSIAD", "autre@ensiad.ma");
        categorieId = categorieRepository.findAllByOrderByIdAsc().get(0).getId();
    }

    @Test
    void listCategories_shouldBePublicAndReturn7SeededCategories() throws Exception {
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7));
    }

    @Test
    void fullLifecycle_publishServePhotoStateTransitionConcurrencyAndDelete() throws Exception {
        MockHttpSession vendeurSession = login("vendeur@ensiad.ma");
        MockHttpSession autreSession = login("autre@ensiad.ma");

        // 1. Publication avec photo PNG valide -> 201
        AnnonceRequest createReq = new AnnonceRequest(
                "PC Portable ThinkPad T14",
                "Ordinateur portable 16 Go RAM, SSD 512 Go, idéal pour les TPs ENSIAD.",
                new BigDecimal("4200.00"),
                categorieId,
                null
        );
        MockMultipartFile jsonPart = new MockMultipartFile(
                "annonce", "", MediaType.APPLICATION_JSON_VALUE, objectMapper.writeValueAsBytes(createReq)
        );
        MockMultipartFile photoPart = new MockMultipartFile(
                "photos", "pc.png", "image/png", VALID_PNG
        );

        MvcResult createdResult = mockMvc.perform(multipart("/api/annonces")
                        .file(jsonPart)
                        .file(photoPart)
                        .session(vendeurSession)
                        .with(csrf()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.etat").value("DISPONIBLE"))
                .andExpect(jsonPath("$.statutModeration").value("EN_ATTENTE"))
                .andExpect(jsonPath("$.photos[0].ordre").value(1))
                .andReturn();

        AnnonceResponse created = objectMapper.readValue(
                createdResult.getResponse().getContentAsString(), AnnonceResponse.class
        );
        String photoUrl = created.photos().get(0).url();

        // 2. La photo est servie publiquement sur GET /photos/{filename}
        mockMvc.perform(get(photoUrl))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        // 3. GET /api/mes-annonces filtre par état
        mockMvc.perform(get("/api/mes-annonces").param("etat", "DISPONIBLE").session(vendeurSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // 4. Autre utilisateur tente de changer l'état -> 403
        mockMvc.perform(patch("/api/annonces/{id}/etat", created.id())
                        .session(autreSession)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ChangerEtatRequest(EtatAnnonce.RESERVEE, created.version(), autreEtudiant.getId())
                        )))
                .andExpect(status().isForbidden());

        // 5. Transition DISPONIBLE -> RESERVEE -> 200
        MvcResult reservedRes = mockMvc.perform(patch("/api/annonces/{id}/etat", created.id())
                        .session(vendeurSession)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ChangerEtatRequest(EtatAnnonce.RESERVEE, created.version(), autreEtudiant.getId())
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.etat").value("RESERVEE"))
                .andReturn();

        AnnonceResponse reserved = objectMapper.readValue(
                reservedRes.getResponse().getContentAsString(), AnnonceResponse.class
        );

        // 6. Test de concurrence sur VENDUE avec la même version (2 appels simultanés : 1 succès 200, 1 conflit 409)
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch startGate = new CountDownLatch(1);
        byte[] vendueBody = objectMapper.writeValueAsBytes(
                new ChangerEtatRequest(EtatAnnonce.VENDUE, reserved.version(), null)
        );

        Callable<Integer> task = () -> {
            startGate.await();
            return mockMvc.perform(patch("/api/annonces/{id}/etat", created.id())
                            .session(vendeurSession)
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(vendueBody))
                    .andReturn()
                    .getResponse()
                    .getStatus();
        };

        Future<Integer> f1 = pool.submit(task);
        Future<Integer> f2 = pool.submit(task);
        startGate.countDown();

        List<Integer> statuses = List.of(f1.get(), f2.get());
        pool.shutdown();
        assertThat(statuses).containsExactlyInAnyOrder(200, 409);

        // 7. Suppression de l'annonce -> 204 et photo supprimée du disque (404)
        mockMvc.perform(delete("/api/annonces/{id}", created.id())
                        .session(vendeurSession)
                        .with(csrf()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(photoUrl))
                .andExpect(status().isNotFound());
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

    private MockHttpSession login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, "SecretPass1"))))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }
}
