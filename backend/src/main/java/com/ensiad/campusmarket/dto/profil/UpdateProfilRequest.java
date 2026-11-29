package com.ensiad.campusmarket.dto.profil;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfilRequest(
        @NotBlank(message = "Le nom complet est obligatoire.")
        @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères.")
        String nom,

        @NotBlank(message = "Le numéro de téléphone est obligatoire.")
        @Pattern(
                regexp = "^[+0-9\\s.-]{6,25}$",
                message = "Le numéro de téléphone est invalide."
        )
        String telephone,

        @Size(max = 80, message = "La filière ne doit pas dépasser 80 caractères.")
        String filiere,

        @Size(max = 30, message = "L'année scolaire ne doit pas dépasser 30 caractères.")
        String anneeScolaire
) {
}
