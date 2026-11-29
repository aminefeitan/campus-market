package com.ensiad.campusmarket.dto.annonce;

import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import jakarta.validation.constraints.NotNull;

public record ChangerEtatRequest(
        @NotNull(message = "Le nouvel état est obligatoire.")
        EtatAnnonce nouvelEtat,

        @NotNull(message = "La version de l'annonce est obligatoire.")
        Long version,

        Long acheteurId
) {
}
