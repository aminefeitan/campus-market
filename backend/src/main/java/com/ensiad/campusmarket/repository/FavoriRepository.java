package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Favori;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FavoriRepository extends JpaRepository<Favori, Long> {

    boolean existsByEtudiantIdAndAnnonceId(Long etudiantId, Long annonceId);

    @EntityGraph(attributePaths = {"annonce", "annonce.categorie", "annonce.vendeur", "annonce.photos"})
    List<Favori> findByEtudiantIdOrderByDateAjoutDesc(Long etudiantId);

    void deleteByEtudiantIdAndAnnonceId(Long etudiantId, Long annonceId);

    void deleteByAnnonceId(Long annonceId);
}
