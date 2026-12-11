package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.moderation.DecisionModerationRequest;
import com.ensiad.campusmarket.dto.moderation.SignalementAdminResponse;
import com.ensiad.campusmarket.service.ModerationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Modération Admin", description = "Gestion des signalements et validation des annonces (réservé ADMIN)")
@SecurityRequirement(name = "cookieAuth")
public class AdminModerationController {

    private final ModerationService moderationService;

    public AdminModerationController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    @GetMapping("/signalements")
    @Operation(summary = "Liste les signalements (filtrable par statut OUVERT ou TRAITE)")
    public ResponseEntity<List<SignalementAdminResponse>> listSignalements(
            @RequestParam(required = false) StatutSignalement statut) {
        return ResponseEntity.ok(moderationService.listSignalements(statut));
    }

    @PostMapping("/signalements/{id}/decision")
    @Operation(summary = "Applique une décision atomique (VALIDER, REJETER ou BANNIR) sur un signalement")
    public ResponseEntity<SignalementAdminResponse> deciderSignalement(
            @PathVariable Long id,
            @Valid @RequestBody DecisionModerationRequest request) {
        return ResponseEntity.ok(moderationService.deciderSurSignalement(id, request.decision()));
    }

    @GetMapping("/annonces")
    @Operation(summary = "Liste les annonces par statut de modération (EN_ATTENTE par défaut)")
    public ResponseEntity<List<AnnonceResponse>> listAnnonces(
            @RequestParam(required = false) StatutModeration statut) {
        return ResponseEntity.ok(moderationService.listAnnoncesParStatut(statut));
    }

    @PostMapping("/annonces/{id}/decision")
    @Operation(summary = "Applique une décision de modération directe (VALIDER, REJETER ou BANNIR) sur une annonce")
    public ResponseEntity<AnnonceResponse> deciderAnnonce(
            @PathVariable Long id,
            @Valid @RequestBody DecisionModerationRequest request) {
        return ResponseEntity.ok(moderationService.deciderSurAnnonce(id, request.decision()));
    }

    @DeleteMapping("/annonces/{id}")
    @Operation(summary = "Supprime définitivement une annonce inappropriée et ses photos")
    public ResponseEntity<Void> supprimerAnnonce(@PathVariable Long id) {
        moderationService.supprimerAnnonce(id);
        return ResponseEntity.noContent().build();
    }
}
