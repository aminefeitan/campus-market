package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.dto.auth.LoginRequest;
import com.ensiad.campusmarket.dto.auth.RegisterRequest;
import com.ensiad.campusmarket.dto.profil.UpdateProfilRequest;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndProfilControllerIntegrationTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private ObjectMapper objectMapper;

        @Autowired
        private UtilisateurRepository utilisateurRepository;

        @Autowired
        private EtudiantRepository etudiantRepository;

        @Autowired
        private PasswordEncoder passwordEncoder;

        @BeforeEach
        void cleanEtudiants() {
                etudiantRepository.deleteAll();
        }

        @Test
        void register_shouldReturn201_andRejectWeakPasswordWith400() throws Exception {
                RegisterRequest invalid = new RegisterRequest(
                                "Yassine", "yassine@ensiad.ma", "short", "short", "+212611223344", "GL", "2A");

                mockMvc.perform(post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(invalid)))
                                .andExpect(status().isBadRequest())
                                .andExpect(jsonPath("$.status").value(400))
                                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                                .andExpect(jsonPath("$.fieldErrors[0].field").value("motDePasse"));

                RegisterRequest valid = new RegisterRequest(
                                "Yassine Amrani", "yassine@ensiad.ma", "MotDePasse1", "MotDePasse1", "+212611223344",
                                "GL", "2A");

                mockMvc.perform(post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(valid)))
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.email").value("yassine@ensiad.ma"))
                                .andExpect(jsonPath("$.role").value("ROLE_ETUDIANT"))
                                .andExpect(jsonPath("$.motDePasse").doesNotExist());

                // Doublon d'email -> 409
                mockMvc.perform(post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(valid)))
                                .andExpect(status().isConflict())
                                .andExpect(jsonPath("$.message").value("Un compte existe déjà avec cette adresse"));
        }

        @Test
        void loginMeProfilAndLogout_fullSessionFlow() throws Exception {
                Etudiant etudiant = new Etudiant();
                etudiant.setNom("Nadia Idrissi");
                etudiant.setEmail("nadia@ensiad.ma");
                etudiant.setMotDePasse(passwordEncoder.encode("SecretPass1"));
                etudiant.setTelephone("+212655443322");
                etudiant.setFiliere("Data Science");
                etudiant.setAnneeScolaire("2A");
                etudiantRepository.save(etudiant);

                mockMvc.perform(post("/api/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                                new LoginRequest("nadia@ensiad.ma", "SecretPass1"))))
                                .andExpect(status().isForbidden());

                // 1. CSRF endpoint accessible (cookie généré automatiquement par Spring
                // Security)
                mockMvc.perform(get("/api/auth/csrf"))
                                .andExpect(status().isOk());

                // 2. Mauvais mot de passe -> 401 message générique
                mockMvc.perform(post("/api/auth/login")
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper
                                                .writeValueAsString(new LoginRequest("nadia@ensiad.ma", "Mauvais1"))))
                                .andExpect(status().isUnauthorized())
                                .andExpect(jsonPath("$.message").value("E-mail ou mot de passe incorrect"));

                // 3. Connexion valide -> 200 + session
                MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                                new LoginRequest("nadia@ensiad.ma", "SecretPass1"))))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.email").value("nadia@ensiad.ma"))
                                .andExpect(jsonPath("$.role").value("ROLE_ETUDIANT"))
                                .andReturn();

                MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
                assertThat(session).isNotNull();

                // 4. /api/auth/me avec session
                mockMvc.perform(get("/api/auth/me").session(session))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.nom").value("Nadia Idrissi"));

                // 5. Route admin interdite à un étudiant -> 403
                mockMvc.perform(get("/api/admin/signalements").session(session))
                                .andExpect(status().isForbidden())
                                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

                // 6. Mise à jour du profil -> 200
                UpdateProfilRequest update = new UpdateProfilRequest("Nadia Idrissi-Alami", "+212699887766",
                                "IA & Data", "3A");
                mockMvc.perform(put("/api/profil")
                                .session(session)
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(update)))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.nom").value("Nadia Idrissi-Alami"))
                                .andExpect(jsonPath("$.anneeScolaire").value("3A"));

                // 7. Déconnexion -> 204 puis /api/auth/me -> 401
                mockMvc.perform(post("/api/auth/logout").session(session).with(csrf()))
                                .andExpect(status().isNoContent());

                mockMvc.perform(get("/api/auth/me").session(session))
                                .andExpect(status().isUnauthorized());
        }

        @Test
        void bannedUser_shouldBeBlockedAtLoginAndDuringActiveSession() throws Exception {
                Etudiant etudiant = new Etudiant();
                etudiant.setNom("Compte Banni");
                etudiant.setEmail("suspect@ensiad.ma");
                etudiant.setMotDePasse(passwordEncoder.encode("SecretPass1"));
                etudiant.setTelephone("+212600112233");
                etudiant.setFiliere("Réseaux");
                etudiant.setAnneeScolaire("1A");
                etudiant.setBanni(false);
                Etudiant saved = etudiantRepository.save(etudiant);

                MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                                new LoginRequest("suspect@ensiad.ma", "SecretPass1"))))
                                .andExpect(status().isOk())
                                .andReturn();

                MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
                assertThat(session).isNotNull();

                // Bannissement en base pendant une session active -> BannedUserFilter rejette
                // avec 403
                saved.setBanni(true);
                utilisateurRepository.save(saved);

                mockMvc.perform(get("/api/profil").session(session))
                                .andExpect(status().isForbidden())
                                .andExpect(jsonPath("$.code").value("COMPTE_SUSPENDU"))
                                .andExpect(jsonPath("$.message").value("Compte suspendu"));

                // Tentative de reconnexion -> 403 sans création de session
                MvcResult bannedLogin = mockMvc.perform(post("/api/auth/login")
                                .with(csrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                                new LoginRequest("suspect@ensiad.ma", "SecretPass1"))))
                                .andExpect(status().isForbidden())
                                .andExpect(jsonPath("$.message").value("Compte suspendu"))
                                .andReturn();

                assertThat(bannedLogin.getRequest().getSession(false)).isNull();
        }

        @Test
        void unauthenticatedRequests_shouldReturn401() throws Exception {
                mockMvc.perform(get("/api/auth/me"))
                                .andExpect(status().isUnauthorized());

                mockMvc.perform(get("/api/profil"))
                                .andExpect(status().isUnauthorized());
        }
}
