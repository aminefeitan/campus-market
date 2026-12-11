package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface AnnonceRepository extends JpaRepository<Annonce, Long>, JpaSpecificationExecutor<Annonce> {

    @EntityGraph(attributePaths = {"photos", "categorie", "vendeur"})
    Optional<Annonce> findWithDetailsById(Long id);

    @Modifying
    @Query("UPDATE Annonce a SET a.nombreVues = a.nombreVues + 1 WHERE a.id = :id")
    void incrementNombreVues(@Param("id") Long id);

    @EntityGraph(attributePaths = {"photos", "categorie", "vendeur"})
    List<Annonce> findByVendeurIdOrderByDatePublicationDesc(Long vendeurId);

    @EntityGraph(attributePaths = {"photos", "categorie", "vendeur"})
    List<Annonce> findByVendeurIdAndEtatOrderByDatePublicationDesc(Long vendeurId, EtatAnnonce etat);

    @EntityGraph(attributePaths = {"photos", "categorie", "vendeur"})
    List<Annonce> findByStatutModerationOrderByDatePublicationDesc(StatutModeration statutModeration);

    @Query("""
            SELECT DISTINCT a
            FROM Annonce a
            JOIN FETCH a.categorie
            JOIN FETCH a.vendeur
            LEFT JOIN FETCH a.photos
            WHERE a.id IN :ids
            ORDER BY a.datePublication DESC, a.id DESC
            """)
    List<Annonce> findAllWithDetailsByIdIn(@Param("ids") List<Long> ids);

    // === Agrégations statistiques en base ===

    @Query("""
            SELECT COUNT(a)
            FROM Annonce a
            WHERE a.statutModeration = com.ensiad.campusmarket.domain.enums.StatutModeration.VALIDEE
              AND a.etat = com.ensiad.campusmarket.domain.enums.EtatAnnonce.DISPONIBLE
              AND a.vendeur.banni = false
            """)
    long countAnnoncesPubliquesDisponibles();

    long countByEtat(EtatAnnonce etat);

    @Query("""
            SELECT COUNT(a)
            FROM Annonce a
            WHERE a.statutModeration = com.ensiad.campusmarket.domain.enums.StatutModeration.VALIDEE
              AND a.etat = com.ensiad.campusmarket.domain.enums.EtatAnnonce.DISPONIBLE
              AND a.vendeur.banni = false
              AND a.datePublication >= :since
            """)
    long countNouveautesDepuis(@Param("since") Instant since);

    @Query("""
            SELECT a.id
            FROM Annonce a
            WHERE a.statutModeration = com.ensiad.campusmarket.domain.enums.StatutModeration.VALIDEE
              AND a.etat = com.ensiad.campusmarket.domain.enums.EtatAnnonce.DISPONIBLE
              AND a.vendeur.banni = false
            ORDER BY a.datePublication DESC, a.id DESC
            """)
    List<Long> findLatestPublicAnnonceIds(Pageable pageable);

    @Query("""
            SELECT c.id,
                   c.libelle,
                   COUNT(CASE WHEN a.id IS NOT NULL AND v.banni = false THEN 1 ELSE NULL END),
                   AVG(CASE WHEN a.id IS NOT NULL AND v.banni = false THEN a.prix ELSE NULL END)
            FROM Categorie c
            LEFT JOIN Annonce a ON a.categorie = c
                AND a.statutModeration = com.ensiad.campusmarket.domain.enums.StatutModeration.VALIDEE
                AND a.etat = com.ensiad.campusmarket.domain.enums.EtatAnnonce.DISPONIBLE
            LEFT JOIN a.vendeur v
            GROUP BY c.id, c.libelle
            ORDER BY c.id ASC
            """)
    List<Object[]> aggregatePublicByCategorie();

    @Query("""
            SELECT c.id, c.libelle, COUNT(a), AVG(a.prix)
            FROM Annonce a
            JOIN a.categorie c
            GROUP BY c.id, c.libelle
            ORDER BY COUNT(a) DESC, c.id ASC
            """)
    List<Object[]> findTopCategories(Pageable pageable);

    @Query("""
            SELECT a.etat, COUNT(a)
            FROM Annonce a
            WHERE a.vendeur.id = :vendeurId
            GROUP BY a.etat
            """)
    List<Object[]> countVendeurByEtat(@Param("vendeurId") Long vendeurId);

    @Query("""
            SELECT a.statutModeration, COUNT(a)
            FROM Annonce a
            WHERE a.vendeur.id = :vendeurId
            GROUP BY a.statutModeration
            """)
    List<Object[]> countVendeurByStatutModeration(@Param("vendeurId") Long vendeurId);

    @Query("""
            SELECT COUNT(a),
                   SUM(CASE WHEN a.etat = com.ensiad.campusmarket.domain.enums.EtatAnnonce.VENDUE THEN a.prix ELSE NULL END),
                   AVG(a.prix)
            FROM Annonce a
            WHERE a.vendeur.id = :vendeurId
            """)
    List<Object[]> aggregateVendeurTotals(@Param("vendeurId") Long vendeurId);

    @Query("""
            SELECT YEAR(a.dateVente), MONTH(a.dateVente), COUNT(a), SUM(a.prix)
            FROM Annonce a
            WHERE a.vendeur.id = :vendeurId
              AND a.etat = com.ensiad.campusmarket.domain.enums.EtatAnnonce.VENDUE
              AND a.dateVente IS NOT NULL
              AND a.dateVente >= :since
            GROUP BY YEAR(a.dateVente), MONTH(a.dateVente)
            ORDER BY YEAR(a.dateVente), MONTH(a.dateVente)
            """)
    List<Object[]> aggregateVendeurMonthlySalesSince(
            @Param("vendeurId") Long vendeurId,
            @Param("since") Instant since
    );

    @Query("""
            SELECT a.statutModeration, COUNT(a)
            FROM Annonce a
            GROUP BY a.statutModeration
            """)
    List<Object[]> countAllByStatutModeration();
}
