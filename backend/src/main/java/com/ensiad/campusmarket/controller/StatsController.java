package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.stats.AcheteurStatsResponse;
import com.ensiad.campusmarket.dto.stats.AdminStatsResponse;
import com.ensiad.campusmarket.dto.stats.PublicStatsResponse;
import com.ensiad.campusmarket.dto.stats.VendeurStatsResponse;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.StatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
@Tag(name = "Statistiques", description = "Indicateurs en lecture seule par espace (public, acheteur, vendeur, admin)")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/public")
    @Operation(summary = "Statistiques publiques de la page d'accueil et 8 dernières annonces validées")
    public ResponseEntity<PublicStatsResponse> publicStats() {
        return ResponseEntity.ok(statsService.getPublicStats());
    }

    @GetMapping("/acheteur")
    @PreAuthorize("hasRole('ETUDIANT')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Statistiques de l'espace acheteur")
    public ResponseEntity<AcheteurStatsResponse> acheteurStats(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(statsService.getAcheteurStats(principal.getId()));
    }

    @GetMapping("/vendeur")
    @PreAuthorize("hasRole('ETUDIANT')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Statistiques de l'espace vendeur")
    public ResponseEntity<VendeurStatsResponse> vendeurStats(
            @AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(statsService.getVendeurStats(principal.getId()));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Statistiques globales de modération (réservé ADMIN)")
    public ResponseEntity<AdminStatsResponse> adminStats() {
        return ResponseEntity.ok(statsService.getAdminStats());
    }
}
