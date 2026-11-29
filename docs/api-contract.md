# Contrat d'API REST — CampusMarket (ENSIAD)

Version : `1.0.0`  
Base URL (dev) : `http://localhost:8080`  
Documentation interactive : `/swagger-ui.html` (spec OpenAPI : `/v3/api-docs`)

---

## 1. Conventions générales

### 1.1 Authentification & Sécurité
- **Session HTTP** : cookie `CM_SESSION` (`HttpOnly`, `SameSite=Lax`). Les appels depuis le frontend utilisent `withCredentials: true`.
- **CSRF** : jeton transmis dans le cookie `XSRF-TOKEN` (`HttpOnly=false`) et renvoyé dans l'en-tête `X-XSRF-TOKEN` pour les requêtes mutantes (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Rôles** :
  - `ROLE_ETUDIANT` : acheteur et vendeur.
  - `ROLE_ADMIN` : modérateur / administrateur.
- **Compte banni** : session immédiatement invalidée, connexion refusée (`403`, code `COMPTE_SUSPENDU`, message `"Compte suspendu"`).

### 1.2 Format standard des erreurs JSON (`@RestControllerAdvice`)
```json
{
  "timestamp": "2026-11-29T10:15:30Z",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Les données saisies sont invalides.",
  "fieldErrors": [
    {
      "field": "prix",
      "message": "Le prix doit être strictement positif."
    }
  ]
}
```
Codes HTTP utilisés : `200`, `201`, `204`, `400` (validation / bornes), `401` (non authentifié), `403` (accès refusé / compte banni / non-propriétaire), `404` (ressource introuvable), `409` (conflit `@Version`, doublon email ou signalement), `413` (fichier > 5 Mo).

---

## 2. Authentification & Profil (`/api/auth/*`, `/api/profil`)

| Méthode | Endpoint | Accès | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Inscription étudiant (`nom`, `email`, `motDePasse`, `confirmationMotDePasse`, `telephone`, `filiere`, `anneeScolaire`). Règle : mot de passe ≥ 8 car. avec lettre + chiffre. Retourne `201`. |
| `POST` | `/api/auth/login` | Public | Connexion (`email`, `motDePasse`). Crée `HttpSession`. Erreur générique `401` `"E-mail ou mot de passe incorrect"` ou `403` `"Compte suspendu"`. |
| `POST` | `/api/auth/logout` | Authentifié | Invalide la session HTTP (`204`). |
| `GET` | `/api/auth/me` | Authentifié | Retourne l'utilisateur courant (`id`, `nom`, `email`, `telephone`, `role`, `filiere`, `anneeScolaire`). `401` si anonyme. |
| `GET` | `/api/profil` | `ETUDIANT` / `ADMIN` | Récupère les informations de profil. |
| `PUT` | `/api/profil` | `ETUDIANT` / `ADMIN` | Met à jour `nom`, `telephone`, et pour un étudiant `filiere`, `anneeScolaire`. |

---

## 3. Catégories & Catalogue public (`/api/categories`, `/api/annonces`)

| Méthode | Endpoint | Accès | Description |
|---|---|---|---|
| `GET` | `/api/categories` | Public | Liste des catégories (`id`, `libelle`). |
| `GET` | `/api/annonces` | Public | Catalogue paginé (taille fixe `12`, tri `datePublication DESC`). Query params : `motCle`, `categorieId`, `prixMin`, `prixMax`, `page` (base 1, défaut `1`, hors bornes → page 1). Retourne `400` si `prixMin < 0`, `prixMax < 0` ou `prixMin > prixMax`. Uniquement `VALIDEE` + `DISPONIBLE`. |
| `GET` | `/api/annonces/{id}` | Public (ou propriétaire/admin si non validée) | Détail complet de l'annonce : infos produit, liste ordonnée des photos, coordonnées vendeur (`nom`, `telephone`, `email`, `filiere`, `anneeScolaire`). |
| `GET` | `/photos/{filename}` | Public | Sert une image stockée sur disque (`jpg`, `png`, `webp`). |

---

## 4. Gestion des annonces vendeur (`/api/annonces`, `/api/mes-annonces`)

| Méthode | Endpoint | Accès | Description |
|---|---|---|---|
| `POST` | `/api/annonces` | `ETUDIANT` | Création d'annonce (`multipart/form-data` : JSON `annonce` + `photos` 1 à 5 fichiers ≤ 5 Mo chacun, vérification magic bytes). État forcé `DISPONIBLE`, statut `EN_ATTENTE`, vendeur issu de la session. |
| `PUT` | `/api/annonces/{id}` | `ETUDIANT` (propriétaire) | Modification d'annonce (`403` si non-propriétaire). Si statut était `VALIDEE`, repasse en `EN_ATTENTE`. |
| `DELETE` | `/api/annonces/{id}` | `ETUDIANT` (propriétaire) | Suppression de l'annonce + suppression physique des fichiers photos sur disque (`204`). |
| `GET` | `/api/mes-annonces` | `ETUDIANT` | Liste des annonces de l'étudiant connecté, filtrable par `?etat=DISPONIBLE|RESERVEE|VENDUE`. |
| `PATCH` | `/api/annonces/{id}/etat` | `ETUDIANT` (propriétaire) | Transition d'état (`DISPONIBLE → RESERVEE → VENDUE`, `VENDUE` final). Body : `{ "nouvelEtat": "RESERVEE", "version": 0, "acheteurId": null }`. Retourne `409` en cas de conflit `@Version` ou transition invalide. |

---

## 5. Signalements & Modération (`/api/annonces/{id}/signalements`, `/api/admin/*`)

| Méthode | Endpoint | Accès | Description |
|---|---|---|---|
| `POST` | `/api/annonces/{id}/signalements` | `ETUDIANT` | Signaler une annonce (`motif`: `CONTENU_INTERDIT`, `ARNAQUE`, `DOUBLON`, `AUTRE`). Interdit sur sa propre annonce (`400`/`403`) ; un seul signalement par utilisateur et par annonce (`409`). |
| `GET` | `/api/admin/signalements` | `ADMIN` | Liste des signalements (`?statut=OUVERT|TRAITE`). `403` pour un étudiant. |
| `POST` | `/api/admin/signalements/{id}/decision` | `ADMIN` | Décision atomique (`VALIDER`, `REJETER`, `BANNIR`). Met à jour l'annonce, clôture les signalements liés (`TRAITE`, `dateTraitement`) et, si `BANNIR`, bannit le vendeur, masque ses annonces et invalide ses sessions actives. |

---

## 6. Statistiques en lecture seule (`/api/stats/*`)

| Méthode | Endpoint | Accès | Description |
|---|---|---|---|
| `GET` | `/api/stats/public` | Public | KPIs publics (annonces disponibles, étudiants inscrits, articles vendus, catégories), répartition par catégorie, 8 dernières annonces validées. |
| `GET` | `/api/stats/acheteur` | `ETUDIANT` | Réservations en cours, signalements émis, nouveautés 7j, prix moyen par catégorie, annonces disponibles par catégorie. |
| `GET` | `/api/stats/vendeur` | `ETUDIANT` | Annonces par état, par statut de modération, CA total des ventes, prix moyen, taux de vente, ventes mensuelles (6 derniers mois). |
| `GET` | `/api/stats/admin` | `ADMIN` | Signalements `OUVERT` vs `TRAITE`, annonces par statut de modération, utilisateurs total/bannis, inscriptions mensuelles (6 mois), top 5 catégories, délai moyen de traitement (en heures). |
