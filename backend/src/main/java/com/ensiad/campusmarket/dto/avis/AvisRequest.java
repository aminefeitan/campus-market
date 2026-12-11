package com.ensiad.campusmarket.dto.avis;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AvisRequest(
        @NotNull(message = "La note est obligatoire.")
        @Min(value = 1, message = "La note doit être comprise entre 1 et 5.")
        @Max(value = 5, message = "La note doit être comprise entre 1 et 5.")
        Integer note,

        @NotBlank(message = "Le commentaire est obligatoire.")
        @Size(min = 5, max = 1000, message = "Le commentaire doit contenir entre 5 et 1000 caractères.")
        String commentaire
) {
}
