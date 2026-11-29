-- ============================================================================
-- CampusMarket (ENSIAD) - V1 : Schéma initial complet + Index de recherche
-- Encodage : utf8mb4 | Collation : utf8mb4_unicode_ci (insensible casse/accents)
-- ============================================================================

CREATE TABLE utilisateur (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(180) NOT NULL,
    mot_de_passe VARCHAR(255) NOT NULL,
    telephone VARCHAR(25) NOT NULL,
    date_inscription DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    banni BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT pk_utilisateur PRIMARY KEY (id),
    CONSTRAINT uk_utilisateur_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_utilisateur_date_inscription
    ON utilisateur (date_inscription);

CREATE TABLE etudiant (
    id BIGINT NOT NULL,
    filiere VARCHAR(80) NOT NULL,
    annee_scolaire VARCHAR(30) NOT NULL,
    CONSTRAINT pk_etudiant PRIMARY KEY (id),
    CONSTRAINT fk_etudiant_utilisateur FOREIGN KEY (id)
        REFERENCES utilisateur (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE administrateur (
    id BIGINT NOT NULL,
    CONSTRAINT pk_administrateur PRIMARY KEY (id),
    CONSTRAINT fk_administrateur_utilisateur FOREIGN KEY (id)
        REFERENCES utilisateur (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categorie (
    id BIGINT NOT NULL AUTO_INCREMENT,
    libelle VARCHAR(60) NOT NULL,
    CONSTRAINT pk_categorie PRIMARY KEY (id),
    CONSTRAINT uk_categorie_libelle UNIQUE (libelle)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE annonce (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titre VARCHAR(100) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    prix DECIMAL(10, 2) NOT NULL,
    date_publication DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    date_vente DATETIME(6) NULL,
    etat VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE',
    statut_moderation VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE',
    version BIGINT NOT NULL DEFAULT 0,
    vendeur_id BIGINT NOT NULL,
    categorie_id BIGINT NOT NULL,
    CONSTRAINT pk_annonce PRIMARY KEY (id),
    CONSTRAINT chk_annonce_prix_positif CHECK (prix > 0),
    CONSTRAINT chk_annonce_etat CHECK (etat IN ('DISPONIBLE', 'RESERVEE', 'VENDUE')),
    CONSTRAINT chk_annonce_statut_moderation CHECK (statut_moderation IN ('EN_ATTENTE', 'VALIDEE', 'REJETEE')),
    CONSTRAINT fk_annonce_vendeur FOREIGN KEY (vendeur_id)
        REFERENCES etudiant (id),
    CONSTRAINT fk_annonce_categorie FOREIGN KEY (categorie_id)
        REFERENCES categorie (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Index composites pour la pagination catalogue, le filtrage et les stats vendeur
CREATE INDEX idx_annonce_catalogue
    ON annonce (statut_moderation, etat, date_publication DESC);

CREATE INDEX idx_annonce_categorie_prix
    ON annonce (statut_moderation, etat, categorie_id, prix, date_publication DESC);

CREATE INDEX idx_annonce_vendeur_etat
    ON annonce (vendeur_id, etat, statut_moderation, date_publication DESC);

CREATE INDEX idx_annonce_date_vente
    ON annonce (etat, date_vente);

-- Index FULLTEXT pour accélérer la recherche mot-clé sur titre + description
CREATE FULLTEXT INDEX ft_annonce_titre_description
    ON annonce (titre, description);

CREATE TABLE photo (
    id BIGINT NOT NULL AUTO_INCREMENT,
    ordre INT NOT NULL,
    url VARCHAR(255) NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT pk_photo PRIMARY KEY (id),
    CONSTRAINT uk_photo_annonce_ordre UNIQUE (annonce_id, ordre),
    CONSTRAINT chk_photo_ordre CHECK (ordre BETWEEN 1 AND 5),
    CONSTRAINT fk_photo_annonce FOREIGN KEY (annonce_id)
        REFERENCES annonce (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reservation (
    id BIGINT NOT NULL AUTO_INCREMENT,
    date_reservation DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT pk_reservation PRIMARY KEY (id),
    CONSTRAINT fk_reservation_etudiant FOREIGN KEY (etudiant_id)
        REFERENCES etudiant (id),
    CONSTRAINT fk_reservation_annonce FOREIGN KEY (annonce_id)
        REFERENCES annonce (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_reservation_etudiant
    ON reservation (etudiant_id, date_reservation DESC);

CREATE INDEX idx_reservation_annonce
    ON reservation (annonce_id);

CREATE TABLE signalement (
    id BIGINT NOT NULL AUTO_INCREMENT,
    motif VARCHAR(30) NOT NULL,
    date_signalement DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    date_traitement DATETIME(6) NULL,
    statut VARCHAR(20) NOT NULL DEFAULT 'OUVERT',
    auteur_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT pk_signalement PRIMARY KEY (id),
    CONSTRAINT uk_signalement_auteur_annonce UNIQUE (auteur_id, annonce_id),
    CONSTRAINT chk_signalement_motif CHECK (motif IN ('CONTENU_INTERDIT', 'ARNAQUE', 'DOUBLON', 'AUTRE')),
    CONSTRAINT chk_signalement_statut CHECK (statut IN ('OUVERT', 'TRAITE')),
    CONSTRAINT fk_signalement_auteur FOREIGN KEY (auteur_id)
        REFERENCES etudiant (id),
    CONSTRAINT fk_signalement_annonce FOREIGN KEY (annonce_id)
        REFERENCES annonce (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_signalement_statut_date
    ON signalement (statut, date_signalement DESC);
