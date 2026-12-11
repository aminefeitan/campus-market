package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.FavoriService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Tag(name = "Favoris & Historique", description = "Gestion des annonces favorites et des consultations récentes")
@SecurityRequirement(name = "cookieAuth")
public class FavoriController {

    private final FavoriService favoriService;

    public FavoriController(FavoriService favoriService) {
        this.favoriService = favoriService;
    }

    @GetMapping("/api/mes-favoris")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Liste les annonces favorites de l'étudiant connecté")
    public ResponseEntity<List<AnnonceResponse>> mesFavoris(@AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(favoriService.listFavoris(principal.getId()));
    }

    @PostMapping("/api/annonces/{id}/favoris")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Ajoute une annonce aux favoris")
    public ResponseEntity<Void> ajouterFavori(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal) {
        favoriService.ajouterFavori(principal.getId(), id);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/api/annonces/{id}/favoris")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Retire une annonce des favoris")
    public ResponseEntity<Void> retirerFavori(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal) {
        favoriService.retirerFavori(principal.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/mes-consultations")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Liste les 8 dernières annonces consultées par l'étudiant connecté")
    public ResponseEntity<List<AnnonceResponse>> mesConsultations(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(favoriService.listConsultationsRecentes(principal.getId()));
    }
}
