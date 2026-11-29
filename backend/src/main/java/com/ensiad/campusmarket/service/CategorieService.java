package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.dto.categorie.CategorieResponse;
import com.ensiad.campusmarket.repository.CategorieRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategorieService {

    private final CategorieRepository categorieRepository;

    public CategorieService(CategorieRepository categorieRepository) {
        this.categorieRepository = categorieRepository;
    }

    @Transactional(readOnly = true)
    public List<CategorieResponse> listAll() {
        return categorieRepository.findAllByOrderByIdAsc()
                .stream()
                .map(CategorieResponse::from)
                .toList();
    }
}
