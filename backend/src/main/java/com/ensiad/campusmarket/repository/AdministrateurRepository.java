package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Administrateur;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdministrateurRepository extends JpaRepository<Administrateur, Long> {
}
