package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.dto.auth.UtilisateurResponse;
import com.ensiad.campusmarket.dto.profil.UpdateProfilRequest;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProfilServiceTest {

    @Mock
    private UtilisateurRepository utilisateurRepository;

    @InjectMocks
    private ProfilService profilService;

    @Test
    void updateProfil_shouldUpdateEtudiantFields() {
        Etudiant etudiant = new Etudiant();
        etudiant.setId(10L);
        etudiant.setNom("Ancien Nom");
        etudiant.setEmail("etudiant@ensiad.ma");
        etudiant.setTelephone("+212600000010");
        etudiant.setFiliere("IA");
        etudiant.setAnneeScolaire("1A");
        etudiant.setDateInscription(Instant.now());

        when(utilisateurRepository.findById(10L)).thenReturn(Optional.of(etudiant));
        when(utilisateurRepository.save(any(Etudiant.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateProfilRequest request = new UpdateProfilRequest(
                "Nouveau Nom",
                "+212611223344",
                "Cybersécurité",
                "3A"
        );

        UtilisateurResponse response = profilService.updateProfil(10L, request);

        assertThat(response.nom()).isEqualTo("Nouveau Nom");
        assertThat(response.telephone()).isEqualTo("+212611223344");
        assertThat(response.filiere()).isEqualTo("Cybersécurité");
        assertThat(response.anneeScolaire()).isEqualTo("3A");
    }

    @Test
    void updateProfil_shouldRejectBlankFiliereForEtudiant() {
        Etudiant etudiant = new Etudiant();
        etudiant.setId(10L);
        when(utilisateurRepository.findById(10L)).thenReturn(Optional.of(etudiant));

        UpdateProfilRequest request = new UpdateProfilRequest("Nom Valide", "+212611223344", "  ", "2A");

        assertThatThrownBy(() -> profilService.updateProfil(10L, request))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(be.getFieldErrors()).extracting("field").containsExactly("filiere");
                });
    }
}
