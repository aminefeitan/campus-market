package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.ConsultationAnnonce;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConsultationAnnonceRepository extends JpaRepository<ConsultationAnnonce, Long> {

    Optional<ConsultationAnnonce> findByEtudiantIdAndAnnonceId(Long etudiantId, Long annonceId);

    @EntityGraph(attributePaths = {"annonce", "annonce.categorie", "annonce.vendeur", "annonce.photos"})
    List<ConsultationAnnonce> findByEtudiantIdOrderByDateConsultationDesc(Long etudiantId, Pageable pageable);

    void deleteByAnnonceId(Long annonceId);
}
