package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SignalementRepository extends JpaRepository<Signalement, Long> {

    boolean existsByAuteurIdAndAnnonceId(Long auteurId, Long annonceId);

    @EntityGraph(attributePaths = {"auteur", "annonce", "annonce.vendeur", "annonce.categorie", "annonce.photos"})
    Optional<Signalement> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"auteur", "annonce", "annonce.vendeur", "annonce.categorie", "annonce.photos"})
    List<Signalement> findAllByOrderByDateSignalementDesc();

    @EntityGraph(attributePaths = {"auteur", "annonce", "annonce.vendeur", "annonce.categorie", "annonce.photos"})
    List<Signalement> findByStatutOrderByDateSignalementDesc(StatutSignalement statut);

    List<Signalement> findByAnnonceIdAndStatut(Long annonceId, StatutSignalement statut);

    List<Signalement> findByAnnonceVendeurIdAndStatut(Long vendeurId, StatutSignalement statut);

    void deleteByAnnonceId(Long annonceId);

    long countByAuteurId(Long auteurId);

    long countByStatut(StatutSignalement statut);

    @Query(
            value = "SELECT COALESCE(AVG(TIMESTAMPDIFF(SECOND, date_signalement, date_traitement)), 0) "
                    + "FROM signalement WHERE statut = 'TRAITE' AND date_traitement IS NOT NULL",
            nativeQuery = true
    )
    Number findAverageProcessingSeconds();
}
