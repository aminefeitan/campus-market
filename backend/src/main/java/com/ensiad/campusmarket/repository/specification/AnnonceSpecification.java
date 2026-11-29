package com.ensiad.campusmarket.repository.specification;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.dto.catalogue.Filtre;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class AnnonceSpecification {

    private AnnonceSpecification() {
    }

    /**
     * Spécification catalogue : uniquement VALIDEE + DISPONIBLE + vendeur non banni,
     * combinée par ET logique avec mot-clé (titre + description, insensible casse/accents
     * via collation MySQL utf8mb4_0900_ai_ci), catégorie et bornes de prix incluses.
     */
    public static Specification<Annonce> catalogueValideEtDisponible(Filtre filtre) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(cb.equal(root.get("statutModeration"), StatutModeration.VALIDEE));
            predicates.add(cb.equal(root.get("etat"), EtatAnnonce.DISPONIBLE));
            predicates.add(cb.isFalse(root.get("vendeur").get("banni")));

            if (filtre != null) {
                if (filtre.motCle() != null && !filtre.motCle().isBlank()) {
                    String escaped = filtre.motCle().trim().toLowerCase(Locale.ROOT)
                            .replace("\\", "\\\\")
                            .replace("%", "\\%")
                            .replace("_", "\\_");
                    String pattern = "%" + escaped + "%";
                    Predicate titreLike = cb.like(cb.lower(root.get("titre")), pattern, '\\');
                    Predicate descriptionLike = cb.like(cb.lower(root.get("description")), pattern, '\\');
                    predicates.add(cb.or(titreLike, descriptionLike));
                }
                if (filtre.categorieId() != null) {
                    predicates.add(cb.equal(root.get("categorie").get("id"), filtre.categorieId()));
                }
                if (filtre.prixMin() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("prix"), filtre.prixMin()));
                }
                if (filtre.prixMax() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("prix"), filtre.prixMax()));
                }
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
