package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.auth.UtilisateurResponse;
import com.ensiad.campusmarket.dto.profil.UpdateProfilRequest;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.ProfilService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profil")
@Tag(name = "Profil", description = "Consultation et mise à jour du profil utilisateur connecté")
@SecurityRequirement(name = "cookieAuth")
public class ProfilController {

    private final ProfilService profilService;

    public ProfilController(ProfilService profilService) {
        this.profilService = profilService;
    }

    @GetMapping
    @Operation(summary = "Récupère le profil de l'utilisateur authentifié")
    public ResponseEntity<UtilisateurResponse> getProfil(@AuthenticationPrincipal CustomUserDetails principal) {
        return ResponseEntity.ok(profilService.getProfil(principal.getId()));
    }

    @PutMapping
    @Operation(summary = "Met à jour le profil de l'utilisateur authentifié")
    public ResponseEntity<UtilisateurResponse> updateProfil(
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody UpdateProfilRequest request) {
        return ResponseEntity.ok(profilService.updateProfil(principal.getId(), request));
    }
}
