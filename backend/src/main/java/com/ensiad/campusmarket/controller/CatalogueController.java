package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.catalogue.CataloguePageResponse;
import com.ensiad.campusmarket.dto.catalogue.Filtre;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.CatalogueService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/annonces")
@Tag(name = "Catalogue", description = "Recherche paginée et fiche détaillée des annonces")
public class CatalogueController {

    private final CatalogueService catalogueService;

    public CatalogueController(CatalogueService catalogueService) {
        this.catalogueService = catalogueService;
    }

    @GetMapping
    @Operation(summary = "Recherche les annonces validées et disponibles (pagination de 12, tri datePublication desc)")
    public ResponseEntity<CataloguePageResponse> rechercher(
            @RequestParam(required = false) String motCle,
            @RequestParam(required = false) Long categorieId,
            @RequestParam(required = false) BigDecimal prixMin,
            @RequestParam(required = false) BigDecimal prixMax,
            @RequestParam(defaultValue = "1") int page) {
        Filtre filtre = new Filtre(motCle, categorieId, prixMin, prixMax);
        return ResponseEntity.ok(catalogueService.rechercher(filtre, page));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Retourne le détail d'une annonce")
    public ResponseEntity<AnnonceResponse> detail(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(catalogueService.getDetailAnnonce(id, principal));
    }
}
