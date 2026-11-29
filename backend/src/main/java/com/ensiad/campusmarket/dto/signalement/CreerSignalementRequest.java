package com.ensiad.campusmarket.dto.signalement;

import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import jakarta.validation.constraints.NotNull;

public record CreerSignalementRequest(
        @NotNull(message = "Le motif du signalement est obligatoire.")
        MotifSignalement motif
) {
}
