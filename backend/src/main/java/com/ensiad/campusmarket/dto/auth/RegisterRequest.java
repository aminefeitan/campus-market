package com.ensiad.campusmarket.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Le nom complet est obligatoire.")
        @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères.")
        String nom,

        @NotBlank(message = "L'adresse e-mail est obligatoire.")
        @Email(message = "Format d'adresse e-mail invalide.")
        @Size(max = 180, message = "L'adresse e-mail ne doit pas dépasser 180 caractères.")
        String email,

        @NotBlank(message = "Le mot de passe est obligatoire.")
        @Pattern(
                regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,128}$",
                message = "Le mot de passe doit contenir au moins 8 caractères dont une lettre et un chiffre."
        )
        String motDePasse,

        @NotBlank(message = "La confirmation du mot de passe est obligatoire.")
        String confirmationMotDePasse,

        @NotBlank(message = "Le numéro de téléphone est obligatoire.")
        @Pattern(
                regexp = "^[+0-9\\s.-]{6,25}$",
                message = "Le numéro de téléphone est invalide."
        )
        String telephone,

        @NotBlank(message = "La filière est obligatoire.")
        @Size(max = 80, message = "La filière ne doit pas dépasser 80 caractères.")
        String filiere,

        @NotBlank(message = "L'année scolaire est obligatoire.")
        @Size(max = 30, message = "L'année scolaire ne doit pas dépasser 30 caractères.")
        String anneeScolaire
) {
}
