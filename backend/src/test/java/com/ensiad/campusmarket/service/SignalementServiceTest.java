package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.signalement.CreerSignalementRequest;
import com.ensiad.campusmarket.dto.signalement.SignalementResponse;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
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
class SignalementServiceTest {

    @Mock
    private SignalementRepository signalementRepository;
    @Mock
    private AnnonceRepository annonceRepository;
    @Mock
    private EtudiantRepository etudiantRepository;

    @InjectMocks
    private SignalementService signalementService;

    @Test
    void signalerAnnonce_shouldCreateOpenReport() {
        Etudiant vendeur = etudiant(1L);
        Etudiant auteur = etudiant(2L);
        Annonce annonce = annonce(10L, vendeur, StatutModeration.VALIDEE);

        when(annonceRepository.findWithDetailsById(10L)).thenReturn(Optional.of(annonce));
        when(signalementRepository.existsByAuteurIdAndAnnonceId(2L, 10L)).thenReturn(false);
        when(etudiantRepository.findById(2L)).thenReturn(Optional.of(auteur));
        when(signalementRepository.saveAndFlush(any(Signalement.class))).thenAnswer(inv -> {
            Signalement s = inv.getArgument(0);
            s.setId(55L);
            s.setDateSignalement(Instant.now());
            return s;
        });

        SignalementResponse resp = signalementService.signalerAnnonce(
                10L, 2L, new CreerSignalementRequest(MotifSignalement.ARNAQUE)
        );

        assertThat(resp.id()).isEqualTo(55L);
        assertThat(resp.statut()).isEqualTo(StatutSignalement.OUVERT);
        assertThat(resp.motif()).isEqualTo(MotifSignalement.ARNAQUE);
    }

    @Test
    void signalerAnnonce_shouldRejectSelfReport() {
        Etudiant vendeur = etudiant(1L);
        Annonce annonce = annonce(10L, vendeur, StatutModeration.VALIDEE);
        when(annonceRepository.findWithDetailsById(10L)).thenReturn(Optional.of(annonce));

        assertThatThrownBy(() -> signalementService.signalerAnnonce(
                10L, 1L, new CreerSignalementRequest(MotifSignalement.AUTRE)
        ))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void signalerAnnonce_shouldRejectDuplicateReportWith409() {
        Etudiant vendeur = etudiant(1L);
        Annonce annonce = annonce(10L, vendeur, StatutModeration.VALIDEE);
        when(annonceRepository.findWithDetailsById(10L)).thenReturn(Optional.of(annonce));
        when(signalementRepository.existsByAuteurIdAndAnnonceId(2L, 10L)).thenReturn(true);

        assertThatThrownBy(() -> signalementService.signalerAnnonce(
                10L, 2L, new CreerSignalementRequest(MotifSignalement.DOUBLON)
        ))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> assertThat(((BusinessException) ex).getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }

    private Etudiant etudiant(Long id) {
        Etudiant e = new Etudiant();
        e.setId(id);
        e.setNom("Etudiant " + id);
        e.setEmail("etudiant" + id + "@ensiad.ma");
        e.setTelephone("+21260000000" + id);
        e.setFiliere("GL");
        e.setAnneeScolaire("2A");
        return e;
    }

    private Annonce annonce(Long id, Etudiant vendeur, StatutModeration statut) {
        Annonce a = new Annonce();
        a.setId(id);
        a.setVendeur(vendeur);
        a.setStatutModeration(statut);
        return a;
    }
}
