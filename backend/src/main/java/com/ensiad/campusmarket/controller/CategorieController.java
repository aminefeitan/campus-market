package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.categorie.CategorieResponse;
import com.ensiad.campusmarket.service.CategorieService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@Tag(name = "Catégories", description = "Référentiel des catégories d'annonces")
public class CategorieController {

    private final CategorieService categorieService;

    public CategorieController(CategorieService categorieService) {
        this.categorieService = categorieService;
    }

    @GetMapping
    @Operation(summary = "Liste toutes les catégories disponibles")
    public ResponseEntity<List<CategorieResponse>> listCategories() {
        return ResponseEntity.ok(categorieService.listAll());
    }
}
