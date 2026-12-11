package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.avis.AvisRequest;
import com.ensiad.campusmarket.dto.avis.AvisResponse;
import com.ensiad.campusmarket.dto.avis.AvisSummaryResponse;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.AvisService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Avis & Évaluations", description = "Consultation, publication, modification et modération des avis")
public class AvisController {

    private final AvisService avisService;

    public AvisController(AvisService avisService) {
        this.avisService = avisService;
    }

    @GetMapping("/api/annonces/{id}/avis")
    @Operation(summary = "Retourne la synthèse des notes et la liste des avis d'une annonce")
    public ResponseEntity<AvisSummaryResponse> getAvis(
            @PathVariable Long id,
            @RequestParam(required = false) Integer note,
            @RequestParam(defaultValue = "RECENT") String tri) {
        return ResponseEntity.ok(avisService.getAvisAnnonce(id, note, tri));
    }

    @PostMapping("/api/annonces/{id}/avis")
    @PreAuthorize("hasRole('ETUDIANT')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Publie un avis sur une annonce (1 par étudiant, interdit sur sa propre annonce)")
    public ResponseEntity<AvisResponse> creerAvis(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody AvisRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(avisService.creerAvis(id, principal.getId(), request));
    }

    @PutMapping("/api/avis/{id}")
    @PreAuthorize("hasRole('ETUDIANT')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Modifie son propre avis")
    public ResponseEntity<AvisResponse> modifierAvis(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody AvisRequest request) {
        return ResponseEntity.ok(avisService.modifierAvis(id, principal.getId(), request));
    }

    @DeleteMapping("/api/avis/{id}")
    @PreAuthorize("hasRole('ETUDIANT')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Supprime son propre avis")
    public ResponseEntity<Void> supprimerAvis(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal) {
        avisService.supprimerAvis(id, principal.getId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/admin/avis/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Supprime un avis inapproprié (réservé ADMIN)")
    public ResponseEntity<Void> supprimerAvisAdmin(@PathVariable Long id) {
        avisService.supprimerAvisAdmin(id);
        return ResponseEntity.noContent().build();
    }
}
