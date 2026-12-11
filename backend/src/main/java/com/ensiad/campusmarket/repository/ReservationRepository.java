package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Reservation;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByAnnonceId(Long annonceId);

    boolean existsByAnnonceIdAndEtudiantId(Long annonceId, Long etudiantId);

    void deleteByAnnonceId(Long annonceId);

    @Query("""
            SELECT COUNT(r)
            FROM Reservation r
            WHERE r.etudiant.id = :etudiantId
              AND r.annonce.etat = :etat
            """)
    long countByEtudiantIdAndAnnonceEtat(
            @Param("etudiantId") Long etudiantId,
            @Param("etat") EtatAnnonce etat
    );
}
