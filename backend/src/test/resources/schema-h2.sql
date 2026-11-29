CREATE TABLE IF NOT EXISTS utilisateur (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    telephone VARCHAR(25) NOT NULL,
    date_inscription TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    banni BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS administrateur (
    id BIGINT PRIMARY KEY,
    CONSTRAINT fk_admin_user FOREIGN KEY (id) REFERENCES utilisateur (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS etudiant (
    id BIGINT PRIMARY KEY,
    filiere VARCHAR(80) NOT NULL,
    annee_scolaire VARCHAR(30) NOT NULL,
    CONSTRAINT fk_etudiant_user FOREIGN KEY (id) REFERENCES utilisateur (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categorie (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS annonce (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(100) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    prix DECIMAL(10, 2) NOT NULL,
    date_publication TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_vente TIMESTAMP NULL,
    etat VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE',
    statut_moderation VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE',
    version BIGINT NOT NULL DEFAULT 0,
    vendeur_id BIGINT NOT NULL,
    categorie_id BIGINT NOT NULL,
    CONSTRAINT fk_annonce_vendeur FOREIGN KEY (vendeur_id) REFERENCES etudiant (id),
    CONSTRAINT fk_annonce_categorie FOREIGN KEY (categorie_id) REFERENCES categorie (id)
);

CREATE TABLE IF NOT EXISTS photo (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ordre INT NOT NULL,
    url VARCHAR(255) NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT fk_photo_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reservation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    date_reservation TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    etudiant_id BIGINT NOT NULL,
    annonce_id BIGINT NOT NULL,
    CONSTRAINT fk_reservation_etudiant FOREIGN KEY (etudiant_id) REFERENCES etudiant (id),
    CONSTRAINT fk_reservation_annonce FOREIGN KEY (annonce_id) REFERENCES annonce (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS signalement (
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

MERGE INTO categorie (libelle) KEY (libelle) VALUES
    ('Livres'),
    ('Calculatrices'),
    ('Fournitures'),
    ('Électronique'),
    ('Vêtements'),
    ('Mobilier'),
    ('Autre');
