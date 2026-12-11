-- ============================================================================
-- CampusMarket (ENSIASD) - V4 : État produit, compteur de vues, favoris & historique
-- ============================================================================

ALTER TABLE annonce
    ADD COLUMN etat_produit VARCHAR(20) NOT NULL DEFAULT 'BON_ETAT',
    ADD COLUMN nombre_vues BIGINT NOT NULL DEFAULT 0,
    ADD CONSTRAINT chk_annonce_etat_produit CHECK (etat_produit IN ('NEUF', 'COMME_NEUF', 'BON_ETAT', 'ETAT_CORRECT'));

CREATE TABLE favori (
    id BIGINT NOT NULL AUTO_INCREMENT,
    date_ajout DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT pk_favori PRIMARY KEY (id),
    CONSTRAINT uk_favori_etudiant_annonce UNIQUE (etudiant_id, annonce_id),
    CONSTRAINT fk_favori_etudiant FOREIGN KEY (etudiant_id)
        REFERENCES etudiant (id) ON DELETE CASCADE,
    CONSTRAINT fk_favori_annonce FOREIGN KEY (annonce_id)
        REFERENCES annonce (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_favori_etudiant_date
    ON favori (etudiant_id, date_ajout DESC);

CREATE TABLE consultation_annonce (
    id BIGINT NOT NULL AUTO_INCREMENT,
    date_consultation DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT pk_consultation_annonce PRIMARY KEY (id),
    CONSTRAINT uk_consultation_etudiant_annonce UNIQUE (etudiant_id, annonce_id),
    CONSTRAINT fk_consultation_etudiant FOREIGN KEY (etudiant_id)
        REFERENCES etudiant (id) ON DELETE CASCADE,
    CONSTRAINT fk_consultation_annonce FOREIGN KEY (annonce_id)
        REFERENCES annonce (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_consultation_etudiant_date
    ON consultation_annonce (etudiant_id, date_consultation DESC);
