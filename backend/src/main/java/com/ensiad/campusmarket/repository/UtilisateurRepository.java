package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {

    Optional<Utilisateur> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Query("SELECT u.banni FROM Utilisateur u WHERE u.id = :id")
    Optional<Boolean> findBanniById(@Param("id") Long id);

    long countByBanniTrue();

    @Query("""
            SELECT YEAR(u.dateInscription), MONTH(u.dateInscription), COUNT(u)
            FROM Utilisateur u
            WHERE u.dateInscription >= :since
            GROUP BY YEAR(u.dateInscription), MONTH(u.dateInscription)
            ORDER BY YEAR(u.dateInscription), MONTH(u.dateInscription)
            """)
    List<Object[]> countMonthlyRegistrationsSince(@Param("since") Instant since);
}
