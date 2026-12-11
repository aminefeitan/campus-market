package com.ensiad.campusmarket.dto.annonce;

import com.ensiad.campusmarket.domain.enums.EtatProduit;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record AnnonceRequest(
        @NotBlank(message = "Le titre est obligatoire.")
        @Size(min = 5, max = 100, message = "Le titre doit contenir entre 5 et 100 caractères.")
        String titre,

        @NotBlank(message = "La description est obligatoire.")
        @Size(min = 20, max = 2000, message = "La description doit contenir entre 20 et 2000 caractères.")
        String description,

        @NotNull(message = "Le prix est obligatoire.")
        @DecimalMin(value = "0.01", message = "Le prix doit être strictement positif.")
        @DecimalMax(value = "99999999.99", message = "Le prix est trop élevé.")
        BigDecimal prix,

        @NotNull(message = "La catégorie est obligatoire.")
        Long categorieId,

        EtatProduit etatProduit
) {
}
