-- ============================================================================
-- CampusMarket (ENSIASD) - V3 : Table des avis et notes produits/vendeurs
-- ============================================================================

CREATE TABLE avis (
    id BIGINT NOT NULL AUTO_INCREMENT,
    note INT NOT NULL,
    commentaire VARCHAR(1000) NOT NULL,
    achat_verifie BOOLEAN NOT NULL DEFAULT FALSE,
    date_creation DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    date_modification DATETIME(6) NULL,
    auteur_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    vendeur_id BIGINT NOT NULL,
    CONSTRAINT pk_avis PRIMARY KEY (id),
    CONSTRAINT uk_avis_auteur_annonce UNIQUE (auteur_id, annonce_id),
    CONSTRAINT chk_avis_note CHECK (note BETWEEN 1 AND 5),
    CONSTRAINT fk_avis_auteur FOREIGN KEY (auteur_id)
        REFERENCES etudiant (id),
    CONSTRAINT fk_avis_annonce FOREIGN KEY (annonce_id)
        REFERENCES annonce (id) ON DELETE CASCADE,
    CONSTRAINT fk_avis_vendeur FOREIGN KEY (vendeur_id)
        REFERENCES etudiant (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_avis_annonce_date
    ON avis (annonce_id, date_creation DESC);

CREATE INDEX idx_avis_vendeur
    ON avis (vendeur_id);
