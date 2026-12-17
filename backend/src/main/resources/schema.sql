-- ============================================================================
-- CampusMarket (ENSIAD) - Schéma H2 pour mode dev
-- ============================================================================

CREATE TABLE utilisateur (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(180) NOT NULL,
    mot_de_passe VARCHAR(255) NOT NULL,
    telephone VARCHAR(25) NOT NULL,
    date_inscription TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    banni BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uk_utilisateur_email UNIQUE (email)
);

CREATE TABLE etudiant (
    id BIGINT PRIMARY KEY,
    filiere VARCHAR(80) NOT NULL,
    annee_scolaire VARCHAR(30) NOT NULL,
    CONSTRAINT fk_etudiant_utilisateur FOREIGN KEY (id) REFERENCES utilisateur (id) ON DELETE CASCADE
);

CREATE TABLE administrateur (
    id BIGINT PRIMARY KEY,
    CONSTRAINT fk_administrateur_utilisateur FOREIGN KEY (id) REFERENCES utilisateur (id) ON DELETE CASCADE
);

CREATE TABLE categorie (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle VARCHAR(60) NOT NULL,
    CONSTRAINT uk_categorie_libelle UNIQUE (libelle)
);

CREATE TABLE annonce (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(100) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    prix DECIMAL(10, 2) NOT NULL,
    date_publication TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_vente TIMESTAMP NULL,
    etat VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE',
    etat_produit VARCHAR(20) NOT NULL DEFAULT 'BON_ETAT',
    nombre_vues BIGINT NOT NULL DEFAULT 0,
    statut_moderation VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE',
    version BIGINT NOT NULL DEFAULT 0,
    vendeur_id BIGINT NOT NULL,
    categorie_id BIGINT NOT NULL,
    CONSTRAINT chk_annonce_etat_produit CHECK (etat_produit IN ('NEUF', 'COMME_NEUF', 'BON_ETAT', 'ETAT_CORRECT')),
    CONSTRAINT fk_annonce_vendeur FOREIGN KEY (vendeur_id) REFERENCES etudiant (id),
    CONSTRAINT fk_annonce_categorie FOREIGN KEY (categorie_id) REFERENCES categorie (id)
);

CREATE TABLE photo (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ordre INT NOT NULL,
    url VARCHAR(255) NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT uk_photo_annonce_ordre UNIQUE (annonce_id, ordre),
    CONSTRAINT fk_photo_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);

CREATE TABLE reservation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    date_reservation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT fk_reservation_etudiant FOREIGN KEY (etudiant_id) REFERENCES etudiant (id),
    CONSTRAINT fk_reservation_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);

CREATE TABLE signalement (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    motif VARCHAR(30) NOT NULL,
    date_signalement TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_traitement TIMESTAMP NULL,
    statut VARCHAR(20) NOT NULL DEFAULT 'OUVERT',
    auteur_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT uk_signalement_auteur_annonce UNIQUE (auteur_id, annonce_id),
    CONSTRAINT fk_signalement_auteur FOREIGN KEY (auteur_id) REFERENCES etudiant (id),
    CONSTRAINT fk_signalement_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);

CREATE TABLE avis (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    note INT NOT NULL,
    commentaire VARCHAR(1000) NOT NULL,
    achat_verifie BOOLEAN NOT NULL DEFAULT FALSE,
    date_creation TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_modification TIMESTAMP(6) NULL,
    auteur_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    vendeur_id BIGINT NOT NULL,
    CONSTRAINT uk_avis_auteur_annonce UNIQUE (auteur_id, annonce_id),
    CONSTRAINT chk_avis_note CHECK (note BETWEEN 1 AND 5),
    CONSTRAINT fk_avis_auteur FOREIGN KEY (auteur_id) REFERENCES etudiant (id),
    CONSTRAINT fk_avis_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE,
    CONSTRAINT fk_avis_vendeur FOREIGN KEY (vendeur_id) REFERENCES etudiant (id)
);

CREATE TABLE favori (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    date_ajout TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT uk_favori_etudiant_annonce UNIQUE (etudiant_id, annonce_id),
    CONSTRAINT fk_favori_etudiant FOREIGN KEY (etudiant_id) REFERENCES etudiant (id) ON DELETE CASCADE,
    CONSTRAINT fk_favori_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);

CREATE TABLE consultation_annonce (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    date_consultation TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT uk_consultation_etudiant_annonce UNIQUE (etudiant_id, annonce_id),
    CONSTRAINT fk_consultation_etudiant FOREIGN KEY (etudiant_id) REFERENCES etudiant (id) ON DELETE CASCADE,
    CONSTRAINT fk_consultation_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);
