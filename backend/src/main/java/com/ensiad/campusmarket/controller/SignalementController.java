package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.signalement.CreerSignalementRequest;
import com.ensiad.campusmarket.dto.signalement.SignalementResponse;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.SignalementService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/annonces/{id}/signalements")
@Tag(name = "Signalements", description = "Signalement d'annonces suspectes ou non conformes par les étudiants")
@SecurityRequirement(name = "cookieAuth")
public class SignalementController {

    private final SignalementService signalementService;

    public SignalementController(SignalementService signalementService) {
        this.signalementService = signalementService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Signale une annonce (interdit sur sa propre annonce, 1 par utilisateur/annonce)")
    public ResponseEntity<SignalementResponse> signaler(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody CreerSignalementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(signalementService.signalerAnnonce(id, principal.getId(), request));
    }
}
