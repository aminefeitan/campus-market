package com.ensiad.campusmarket.repository;

import com.ensiad.campusmarket.domain.entity.Categorie;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategorieRepository extends JpaRepository<Categorie, Long> {

    List<Categorie> findAllByOrderByIdAsc();
}
