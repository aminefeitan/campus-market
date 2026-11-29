package com.ensiad.campusmarket.dto.signalement;

import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;

import java.time.Instant;

public record SignalementResponse(
        Long id,
        MotifSignalement motif,
        StatutSignalement statut,
        Instant dateSignalement,
        Long annonceId
) {
    public static SignalementResponse from(Signalement signalement) {
        return new SignalementResponse(
                signalement.getId(),
                signalement.getMotif(),
                signalement.getStatut(),
                signalement.getDateSignalement(),
                signalement.getAnnonce().getId()
        );
    }
}
