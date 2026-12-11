package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Avis;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AvisRepository extends JpaRepository<Avis, Long> {

    boolean existsByAuteurIdAndAnnonceId(Long auteurId, Long annonceId);

    @EntityGraph(attributePaths = {"auteur", "annonce", "vendeur"})
    Optional<Avis> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"auteur", "annonce", "vendeur"})
    List<Avis> findByAnnonceId(Long annonceId, Sort sort);

    @EntityGraph(attributePaths = {"auteur", "annonce", "vendeur"})
    List<Avis> findByAnnonceIdAndNote(Long annonceId, Integer note, Sort sort);

    @Query("SELECT a.note, COUNT(a) FROM Avis a WHERE a.annonce.id = :annonceId GROUP BY a.note")
    List<Object[]> countDistributionByAnnonceId(@Param("annonceId") Long annonceId);

    @Query("SELECT COALESCE(AVG(a.note), 0), COUNT(a) FROM Avis a WHERE a.vendeur.id = :vendeurId")
    List<Object[]> aggregateByVendeurId(@Param("vendeurId") Long vendeurId);

    void deleteByAnnonceId(Long annonceId);
}
