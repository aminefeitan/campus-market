package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.dto.moderation.AdminUserResponse;
import com.ensiad.campusmarket.service.ModerationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/utilisateurs")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Utilisateurs Admin", description = "Liste, bannissement et débannissement des comptes étudiants (réservé ADMIN)")
@SecurityRequirement(name = "cookieAuth")
public class AdminUserController {

    private final ModerationService moderationService;

    public AdminUserController(ModerationService moderationService) {
        this.moderationService = moderationService;
    }

    @GetMapping
    @Operation(summary = "Liste tous les comptes étudiants")
    public ResponseEntity<List<AdminUserResponse>> listUtilisateurs() {
        return ResponseEntity.ok(moderationService.listUtilisateurs());
    }

    @PostMapping("/{id}/bannir")
    @Operation(summary = "Bannit un compte étudiant, invalide ses sessions et rejette ses annonces")
    public ResponseEntity<AdminUserResponse> bannir(@PathVariable Long id) {
        return ResponseEntity.ok(moderationService.bannirUtilisateur(id));
    }

    @PostMapping("/{id}/debannir")
    @Operation(summary = "Lève la suspension d'un compte étudiant")
    public ResponseEntity<AdminUserResponse> debannir(@PathVariable Long id) {
        return ResponseEntity.ok(moderationService.debannirUtilisateur(id));
    }
}
