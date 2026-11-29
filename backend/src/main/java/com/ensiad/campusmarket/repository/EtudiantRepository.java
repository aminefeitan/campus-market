package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EtudiantRepository extends JpaRepository<Etudiant, Long> {

    long countByBanniFalse();
}
