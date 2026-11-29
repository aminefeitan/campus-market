package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.stats.AcheteurStatsResponse;
import com.ensiad.campusmarket.dto.stats.AdminStatsResponse;
import com.ensiad.campusmarket.dto.stats.CategorieStatItem;
import com.ensiad.campusmarket.dto.stats.MonthlyStatItem;
import com.ensiad.campusmarket.dto.stats.PublicStatsResponse;
import com.ensiad.campusmarket.dto.stats.StatCountItem;
import com.ensiad.campusmarket.dto.stats.VendeurStatsResponse;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class StatsService {

    private final AnnonceRepository annonceRepository;
    private final CategorieRepository categorieRepository;
    private final EtudiantRepository etudiantRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final ReservationRepository reservationRepository;
    private final SignalementRepository signalementRepository;

    public StatsService(
            AnnonceRepository annonceRepository,
            CategorieRepository categorieRepository,
            EtudiantRepository etudiantRepository,
            UtilisateurRepository utilisateurRepository,
            ReservationRepository reservationRepository,
            SignalementRepository signalementRepository) {
        this.annonceRepository = annonceRepository;
        this.categorieRepository = categorieRepository;
        this.etudiantRepository = etudiantRepository;
        this.utilisateurRepository = utilisateurRepository;
        this.reservationRepository = reservationRepository;
        this.signalementRepository = signalementRepository;
    }

    @Transactional(readOnly = true)
    public PublicStatsResponse getPublicStats() {
        long annoncesDisponibles = annonceRepository.countAnnoncesPubliquesDisponibles();
        long etudiantsInscrits = etudiantRepository.countByBanniFalse();
        long articlesVendus = annonceRepository.countByEtat(EtatAnnonce.VENDUE);
        long nombreCategories = categorieRepository.count();

        List<CategorieStatItem> repartition = mapCategorieStats(annonceRepository.aggregatePublicByCategorie());

        List<Long> latestIds = annonceRepository.findLatestPublicAnnonceIds(PageRequest.of(0, 8));
        List<AnnonceResponse> dernieres = latestIds.isEmpty()
                ? List.of()
                : annonceRepository.findAllWithDetailsByIdIn(latestIds).stream()
                        .map(AnnonceResponse::from)
                        .toList();

        return new PublicStatsResponse(
                annoncesDisponibles,
                etudiantsInscrits,
                articlesVendus,
                nombreCategories,
                repartition,
                dernieres
        );
    }

    @Transactional(readOnly = true)
    public AcheteurStatsResponse getAcheteurStats(Long etudiantId) {
        long reservationsEnCours = reservationRepository.countByEtudiantIdAndAnnonceEtat(
                etudiantId, EtatAnnonce.RESERVEE
        );
        long signalementsEmis = signalementRepository.countByAuteurId(etudiantId);
        Instant sevenDaysAgo = Instant.now().minus(7, ChronoUnit.DAYS);
        long nouveautes7Jours = annonceRepository.countNouveautesDepuis(sevenDaysAgo);
        List<CategorieStatItem> statsParCategorie = mapCategorieStats(annonceRepository.aggregatePublicByCategorie());

        return new AcheteurStatsResponse(
                reservationsEnCours,
                signalementsEmis,
                nouveautes7Jours,
                statsParCategorie
        );
    }

    @Transactional(readOnly = true)
    public VendeurStatsResponse getVendeurStats(Long vendeurId) {
        Map<EtatAnnonce, Long> etatMap = new EnumMap<>(EtatAnnonce.class);
        for (EtatAnnonce e : EtatAnnonce.values()) {
            etatMap.put(e, 0L);
        }
        for (Object[] row : annonceRepository.countVendeurByEtat(vendeurId)) {
            EtatAnnonce etat = (EtatAnnonce) row[0];
            long count = ((Number) row[1]).longValue();
            etatMap.put(etat, count);
        }
        List<StatCountItem> annoncesParEtat = etatMap.entrySet().stream()
                .map(entry -> new StatCountItem(entry.getKey().name(), entry.getValue()))
                .toList();

        Map<StatutModeration, Long> moderationMap = new EnumMap<>(StatutModeration.class);
        for (StatutModeration s : StatutModeration.values()) {
            moderationMap.put(s, 0L);
        }
        for (Object[] row : annonceRepository.countVendeurByStatutModeration(vendeurId)) {
            StatutModeration statut = (StatutModeration) row[0];
            long count = ((Number) row[1]).longValue();
            moderationMap.put(statut, count);
        }
        List<StatCountItem> annoncesParStatut = moderationMap.entrySet().stream()
                .map(entry -> new StatCountItem(entry.getKey().name(), entry.getValue()))
                .toList();

        long totalAnnonces = 0L;
        BigDecimal chiffreAffairesTotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal prixMoyen = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        List<Object[]> totalsRows = annonceRepository.aggregateVendeurTotals(vendeurId);
        if (!totalsRows.isEmpty()) {
            Object[] row = totalsRows.get(0);
            totalAnnonces = ((Number) row[0]).longValue();
            chiffreAffairesTotal = toScaledBigDecimal((Number) row[1]);
            prixMoyen = toScaledBigDecimal((Number) row[2]);
        }

        long venduesCount = etatMap.getOrDefault(EtatAnnonce.VENDUE, 0L);
        double tauxVente = totalAnnonces == 0
                ? 0.0
                : Math.round((venduesCount * 1000.0) / totalAnnonces) / 10.0;

        Instant sixMonthsStart = sixMonthsAgoStart();
        List<MonthlyStatItem> ventesParMois = buildSixMonthSeries(
                annonceRepository.aggregateVendeurMonthlySalesSince(vendeurId, sixMonthsStart),
                true
        );

        return new VendeurStatsResponse(
                totalAnnonces,
                annoncesParEtat,
                annoncesParStatut,
                chiffreAffairesTotal,
                prixMoyen,
                tauxVente,
                ventesParMois
        );
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse getAdminStats() {
        long signalementsOuverts = signalementRepository.countByStatut(StatutSignalement.OUVERT);
        long signalementsTraites = signalementRepository.countByStatut(StatutSignalement.TRAITE);

        Map<StatutModeration, Long> moderationMap = new EnumMap<>(StatutModeration.class);
        for (StatutModeration s : StatutModeration.values()) {
            moderationMap.put(s, 0L);
        }
        for (Object[] row : annonceRepository.countAllByStatutModeration()) {
            StatutModeration statut = (StatutModeration) row[0];
            long count = ((Number) row[1]).longValue();
            moderationMap.put(statut, count);
        }
        List<StatCountItem> annoncesParStatut = moderationMap.entrySet().stream()
                .map(entry -> new StatCountItem(entry.getKey().name(), entry.getValue()))
                .toList();

        long totalUtilisateurs = utilisateurRepository.count();
        long utilisateursBannis = utilisateurRepository.countByBanniTrue();

        Instant sixMonthsStart = sixMonthsAgoStart();
        List<MonthlyStatItem> inscriptionsParMois = buildSixMonthSeries(
                utilisateurRepository.countMonthlyRegistrationsSince(sixMonthsStart),
                false
        );

        List<CategorieStatItem> topCategories = mapCategorieStats(
                annonceRepository.findTopCategories(PageRequest.of(0, 5))
        );

        Number avgSeconds = signalementRepository.findAverageProcessingSeconds();
        double seconds = avgSeconds != null ? avgSeconds.doubleValue() : 0.0;
        double delaiMoyenHeures = Math.round((seconds / 3600.0) * 10.0) / 10.0;

        return new AdminStatsResponse(
                signalementsOuverts,
                signalementsTraites,
                annoncesParStatut,
                totalUtilisateurs,
                utilisateursBannis,
                inscriptionsParMois,
                topCategories,
                delaiMoyenHeures
        );
    }

    private List<CategorieStatItem> mapCategorieStats(List<Object[]> rows) {
        return rows.stream()
                .map(row -> new CategorieStatItem(
                        ((Number) row[0]).longValue(),
                        (String) row[1],
                        ((Number) row[2]).longValue(),
                        toScaledBigDecimal((Number) row[3])
                ))
                .toList();
    }

    private BigDecimal toScaledBigDecimal(Number number) {
        if (number == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        if (number instanceof BigDecimal bd) {
            return bd.setScale(2, RoundingMode.HALF_UP);
        }
        return BigDecimal.valueOf(number.doubleValue()).setScale(2, RoundingMode.HALF_UP);
    }

    private Instant sixMonthsAgoStart() {
        YearMonth startMonth = YearMonth.now(ZoneOffset.UTC).minusMonths(5);
        LocalDate firstDay = startMonth.atDay(1);
        return firstDay.atStartOfDay().toInstant(ZoneOffset.UTC);
    }

    private List<MonthlyStatItem> buildSixMonthSeries(List<Object[]> rows, boolean hasMontant) {
        Map<YearMonth, MonthlyStatItem> byMonth = new HashMap<>();
        for (Object[] row : rows) {
            int year = ((Number) row[0]).intValue();
            int month = ((Number) row[1]).intValue();
            long count = ((Number) row[2]).longValue();
            BigDecimal montant = hasMontant
                    ? toScaledBigDecimal((Number) row[3])
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            YearMonth ym = YearMonth.of(year, month);
            byMonth.put(ym, new MonthlyStatItem(ym.toString(), count, montant));
        }

        YearMonth current = YearMonth.now(ZoneOffset.UTC);
        List<MonthlyStatItem> series = new ArrayList<>(6);
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            series.add(byMonth.getOrDefault(
                    ym,
                    new MonthlyStatItem(ym.toString(), 0L, BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
            ));
        }
        return series;
    }
}
