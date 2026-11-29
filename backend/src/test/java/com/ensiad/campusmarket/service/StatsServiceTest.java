package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.stats.AdminStatsResponse;
import com.ensiad.campusmarket.dto.stats.PublicStatsResponse;
import com.ensiad.campusmarket.dto.stats.VendeurStatsResponse;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StatsServiceTest {

    @Mock
    private AnnonceRepository annonceRepository;
    @Mock
    private CategorieRepository categorieRepository;
    @Mock
    private EtudiantRepository etudiantRepository;
    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private SignalementRepository signalementRepository;

    @InjectMocks
    private StatsService statsService;

    @Test
    void getPublicStats_shouldAggregateCountsAndCategories() {
        when(annonceRepository.countAnnoncesPubliquesDisponibles()).thenReturn(15L);
        when(etudiantRepository.countByBanniFalse()).thenReturn(42L);
        when(annonceRepository.countByEtat(EtatAnnonce.VENDUE)).thenReturn(9L);
        when(categorieRepository.count()).thenReturn(7L);
        when(annonceRepository.aggregatePublicByCategorie()).thenReturn(List.of(
                new Object[]{1L, "Livres", 10L, 125.50},
                new Object[]{2L, "Calculatrices", 0L, null}
        ));
        when(annonceRepository.findLatestPublicAnnonceIds(any())).thenReturn(List.of());

        PublicStatsResponse response = statsService.getPublicStats();

        assertThat(response.annoncesDisponibles()).isEqualTo(15L);
        assertThat(response.etudiantsInscrits()).isEqualTo(42L);
        assertThat(response.articlesVendus()).isEqualTo(9L);
        assertThat(response.nombreCategories()).isEqualTo(7L);
        assertThat(response.repartitionParCategorie()).hasSize(2);
        assertThat(response.repartitionParCategorie().get(0).prixMoyen()).isEqualByComparingTo("125.50");
        assertThat(response.repartitionParCategorie().get(1).prixMoyen()).isEqualByComparingTo("0.00");
    }

    @Test
    void getVendeurStats_shouldComputeTauxVenteAndSixMonthSeries() {
        YearMonth now = YearMonth.now(ZoneOffset.UTC);

        when(annonceRepository.countVendeurByEtat(1L)).thenReturn(List.of(
                new Object[]{EtatAnnonce.DISPONIBLE, 2L},
                new Object[]{EtatAnnonce.VENDUE, 2L}
        ));
        when(annonceRepository.countVendeurByStatutModeration(1L)).thenReturn(Collections.singletonList(
                new Object[]{StatutModeration.VALIDEE, 4L}
        ));
        when(annonceRepository.aggregateVendeurTotals(1L)).thenReturn(
                Collections.singletonList(new Object[]{4L, new BigDecimal("600.00"), 200.0})
        );
        when(annonceRepository.aggregateVendeurMonthlySalesSince(eq(1L), any())).thenReturn(
                Collections.singletonList(new Object[]{now.getYear(), now.getMonthValue(), 2L, new BigDecimal("600.00")})
        );

        VendeurStatsResponse response = statsService.getVendeurStats(1L);

        assertThat(response.totalAnnonces()).isEqualTo(4L);
        assertThat(response.chiffreAffairesTotal()).isEqualByComparingTo("600.00");
        assertThat(response.prixMoyen()).isEqualByComparingTo("200.00");
        assertThat(response.tauxVentePourcent()).isEqualTo(50.0);
        assertThat(response.ventesParMois()).hasSize(6);
        assertThat(response.ventesParMois().get(5).mois()).isEqualTo(now.toString());
        assertThat(response.ventesParMois().get(5).count()).isEqualTo(2L);
        assertThat(response.ventesParMois().get(5).montant()).isEqualByComparingTo("600.00");
    }

    @Test
    void getAdminStats_shouldComputeResolutionDelayInHours() {
        when(signalementRepository.countByStatut(StatutSignalement.OUVERT)).thenReturn(3L);
        when(signalementRepository.countByStatut(StatutSignalement.TRAITE)).thenReturn(7L);
        when(annonceRepository.countAllByStatutModeration()).thenReturn(List.of());
        when(utilisateurRepository.count()).thenReturn(20L);
        when(utilisateurRepository.countByBanniTrue()).thenReturn(2L);
        when(utilisateurRepository.countMonthlyRegistrationsSince(any())).thenReturn(List.of());
        when(annonceRepository.findTopCategories(any())).thenReturn(List.of());
        when(signalementRepository.findAverageProcessingSeconds()).thenReturn(9000.0); // 2.5 heures

        AdminStatsResponse response = statsService.getAdminStats();

        assertThat(response.signalementsOuverts()).isEqualTo(3L);
        assertThat(response.signalementsTraites()).isEqualTo(7L);
        assertThat(response.totalUtilisateurs()).isEqualTo(20L);
        assertThat(response.utilisateursBannis()).isEqualTo(2L);
        assertThat(response.inscriptionsParMois()).hasSize(6);
        assertThat(response.delaiMoyenTraitementHeures()).isEqualTo(2.5);
    }
}
