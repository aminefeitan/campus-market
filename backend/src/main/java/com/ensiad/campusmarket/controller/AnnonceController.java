package com.ensiad.campusmarket.controller;

import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.dto.annonce.AnnonceRequest;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.annonce.ChangerEtatRequest;
import com.ensiad.campusmarket.security.CustomUserDetails;
import com.ensiad.campusmarket.service.AnnonceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@Tag(name = "Annonces vendeur", description = "Publication, modification, suppression et gestion d'état des annonces")
@SecurityRequirement(name = "cookieAuth")
public class AnnonceController {

    private final AnnonceService annonceService;

    public AnnonceController(AnnonceService annonceService) {
        this.annonceService = annonceService;
    }

    @PostMapping(value = "/api/annonces", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Publie une nouvelle annonce avec 1 à 5 photos")
    public ResponseEntity<AnnonceResponse> createAnnonce(
            @AuthenticationPrincipal CustomUserDetails principal,
            @RequestPart("annonce") @Valid AnnonceRequest request,
            @RequestPart("photos") List<MultipartFile> photos) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(annonceService.createAnnonce(principal.getId(), request, photos));
    }

    @PutMapping(value = "/api/annonces/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Modifie une annonce existante (remet EN_ATTENTE si elle était VALIDEE)")
    public ResponseEntity<AnnonceResponse> updateAnnonce(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal,
            @RequestPart("annonce") @Valid AnnonceRequest request,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos) {
        return ResponseEntity.ok(annonceService.updateAnnonce(id, principal.getId(), request, photos));
    }

    @DeleteMapping("/api/annonces/{id}")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Supprime une annonce et ses fichiers photos")
    public ResponseEntity<Void> deleteAnnonce(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal) {
        annonceService.deleteAnnonce(id, principal.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/mes-annonces")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Liste les annonces publiées par l'étudiant connecté")
    public ResponseEntity<List<AnnonceResponse>> mesAnnonces(
            @AuthenticationPrincipal CustomUserDetails principal,
            @RequestParam(required = false) EtatAnnonce etat) {
        return ResponseEntity.ok(annonceService.listMesAnnonces(principal.getId(), etat));
    }

    @PatchMapping("/api/annonces/{id}/etat")
    @PreAuthorize("hasRole('ETUDIANT')")
    @Operation(summary = "Fait évoluer la disponibilité d'une annonce avec verrouillage optimiste")
    public ResponseEntity<AnnonceResponse> changerEtat(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal,
            @Valid @RequestBody ChangerEtatRequest request) {
        return ResponseEntity.ok(annonceService.changerEtat(id, principal.getId(), request));
    }
}
