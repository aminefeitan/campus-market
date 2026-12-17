# CampusMarket — ENSIAD

Plateforme web d'achat et de vente de produits de seconde main entre étudiants de l'**ENSIAD** (projet Gestion de Projet & Génie Logiciel, MVP).

---

## 📋 Table des matières

- [Architecture & Stack technique](#architecture--stack-technique)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Lancement rapide (Docker)](#lancement-rapide-docker)
- [Lancement local (Développement)](#lancement-local-développement)
- [Comptes de démonstration](#comptes-de-démonstration)
- [Tests automatisés](#tests-automatisés)
- [Structure du projet](#structure-du-projet)
- [API Documentation](#api-documentation)

---

## 🏗️ Architecture & Stack technique

### Backend

- **Langage** : Java 17+
- **Framework** : Spring Boot 3.3
- **Sécurité** : Spring Security (Session HTTP + Cookie CSRF, CORS)
- **Base de données** : Spring Data JPA / Hibernate
- **Validation** : Bean Validation
- **Migrations** : Flyway
- **API Documentation** : SpringDoc OpenAPI (Swagger UI)
- **Tests** : JUnit 5, Mockito, MockMvc

### Frontend

- **Framework** : Angular 17+ (Standalone components, Signals, Lazy loading)
- **Styling** : Tailwind CSS 3
- **Charts** : Chart.js (ng2-charts)
- **Forms** : Reactive Forms
- **Tests** : Jasmine, Karma

### Base de données

- **MySQL 8** (utf8mb4, collation utf8mb4_unicode_ci)
- **H2** (pour les tests)

### Architecture

- **Pattern** : Architecture en couches (Controller → Service → Repository)
- **DTO** : Objets de transfert de données dédiés
- **Gestion d'erreurs** : Centralisée via @RestControllerAdvice

---

## 📦 Prérequis

### Pour Docker (recommandé)

- Docker Desktop
- Docker Compose

### Pour le développement local

- **Java** : JDK 17 ou supérieur
- **Maven** : 3.8+
- **Node.js** : 18+ ou 20+
- **npm** : 9+
- **MySQL** : 8.0+ (ou utiliser XAMPP)

---

## 🚀 Installation

### Option 1 : Docker Compose (Recommandé)

1. **Cloner le projet**

```bash
git clone <repository-url>
cd CampusMarket
```

2. **Configurer les variables d'environnement**

```bash
cp .env.example .env
```

3. **Lancer tous les services**

```bash
docker compose up --build -d
```

4. **Vérifier l'état des services**

```bash
docker compose ps
```

### Option 2 : Développement local

#### 1. Base de données MySQL

**Avec Docker :**

```bash
docker compose up -d mysql
```

**Avec XAMPP :**

- Démarrer MySQL depuis XAMPP Control Panel
- Créer la base de données :

```sql
CREATE DATABASE campusmarket CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 2. Backend Spring Boot

```bash
cd backend

# Sur Windows (PowerShell)
$env:SPRING_PROFILES_ACTIVE="dev"
$env:MYSQL_DATABASE="campusmarket"
$env:MYSQL_USER="root"
$env:MYSQL_PASSWORD=""
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:ADMIN_EMAIL="admin@ensiad.ma"
$env:ADMIN_PASSWORD="ChangeMeAdmin123!"
$env:CORS_ALLOWED_ORIGINS="http://localhost:4200"
mvn spring-boot:run

# Sur Linux/Mac
export SPRING_PROFILES_ACTIVE=dev
export MYSQL_DATABASE=campusmarket
export MYSQL_USER=root
export MYSQL_PASSWORD=
export DB_HOST=localhost
export DB_PORT=3306
export ADMIN_EMAIL=admin@ensiad.ma
export ADMIN_PASSWORD=ChangeMeAdmin123!
export CORS_ALLOWED_ORIGINS=http://localhost:4200
./mvnw spring-boot:run
```

Pour démarrer le backend de démonstration sans MySQL depuis Windows CMD, à la racine du dépôt :

```cmd
mvn -f backend\pom.xml "-Dspring-boot.run.arguments=--spring.config.location=file:src/test/resources/application-test.yml --server.port=8081" spring-boot:run
```

Cette configuration utilise H2 en mémoire. Swagger est disponible sur `http://localhost:8081/swagger-ui/index.html`.

#### 3. Frontend Angular

```bash
cd frontend

# Installer les dépendances
npm install --legacy-peer-deps

# Lancer le serveur de développement
npm start
```

---

## 🐳 Lancement rapide (Docker)

Une fois les services démarrés :

- **Application Web** : http://localhost
- **API Backend** : http://localhost:8080
- **Swagger UI** : http://localhost:8080/swagger-ui.html
- **API Documentation** : http://localhost:8080/v3/api-docs

---

## 💻 Lancement local (Développement)

### Accès à l'application

- **Frontend** : http://localhost:4200
- **Backend API** : http://localhost:8080
- **Swagger UI** : http://localhost:8080/swagger-ui.html

---

## 🔑 Comptes de démonstration

### Administrateur

| Champ            | Valeur                                                        |
| ---------------- | ------------------------------------------------------------- |
| **Email**        | `admin@ensiad.ma`                                             |
| **Mot de passe** | `ChangeMeAdmin123!`                                           |
| **Rôle**         | Administrateur                                                |
| **Accès**        | Modération, validation des annonces, gestion des signalements |

### Étudiants (Comptes de démonstration)

Tous les comptes étudiants utilisent le même mot de passe par défaut.

| Nom            | Email                     | Mot de passe      | Rôle     |
| -------------- | ------------------------- | ----------------- | -------- |
| Salma Benali   | `salma.benali@ensiad.ma`  | `CampusDemo2026!` | Étudiant |
| Youssef Alami  | `youssef.alami@ensiad.ma` | `CampusDemo2026!` | Étudiant |
| Nadia Chraibi  | `nadia.chraibi@ensiad.ma` | `CampusDemo2026!` | Étudiant |
| Karim Idrissi  | `karim.idrissi@ensiad.ma` | `CampusDemo2026!` | Étudiant |
| Imane Tazi     | `imane.tazi@ensiad.ma`    | `CampusDemo2026!` | Étudiant |
| Hamza Berrada  | `hamza.berrada@ensiad.ma` | `CampusDemo2026!` | Étudiant |
| Kenza El Fassi | `kenza.elfassi@ensiad.ma` | `CampusDemo2026!` | Étudiant |
| Omar Mansouri  | `omar.mansouri@ensiad.ma` | `CampusDemo2026!` | Étudiant |
| Rania Kettani  | `rania.kettani@ensiad.ma` | `CampusDemo2026!` | Étudiant |

### Compte de test (Banni)

| Champ            | Valeur                                        |
| ---------------- | --------------------------------------------- |
| **Email**        | `compte.suspendu@ensiad.ma`                   |
| **Mot de passe** | `CampusDemo2026!`                             |
| **Rôle**         | Étudiant (banni)                              |
| **Utilisation**  | Tester la fonctionnalité de blocage de compte |

### Données initiales

Au premier démarrage avec le profil `dev`, le système crée automatiquement :

- **1 administrateur**
- **10 étudiants** (dont 1 banni pour les tests)
- **30 annonces** multi-catégories
- **7 catégories** (Livres, Calculatrices, Fournitures, Électronique, Vêtements, Mobilier, Autre)
- **4 signalements** (2 ouverts, 2 traités)

---

## 🧪 Tests automatisés

Les tests automatisés du backend utilisent JUnit 5, Mockito, Spring Boot et H2 en mémoire. Depuis la racine du dépôt, les commandes suivantes fonctionnent dans **Windows CMD** (Maven et Java 17+ doivent être disponibles). Elles n'affichent que le résumé des tests exécutés et réussis.

```cmd
npm run --silent test:unit
npm run --silent test:integration
npm run --silent test:system
npm run --silent test:performance
```

Le test système démarre l'application sur un port aléatoire et vérifie l'inscription via HTTP réel. Le test de performance mesure 20 inscriptions après 2 requêtes de chauffe; il affiche le taux de réussite, la latence moyenne/P95/maximale et le débit.

Exécuter toute la suite :

```cmd
npm run --silent test
```

---

## 📁 Structure du projet

```
CampusMarket/
├── backend/                 # Application Spring Boot
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/        # Code source Java
│   │   │   │   └── com/ensiad/campusmarket/
│   │   │   │       ├── controller/      # Contrôleurs REST
│   │   │   │       ├── service/         # Logique métier
│   │   │   │       ├── repository/      # Accès aux données
│   │   │   │       ├── domain/entity/   # Entités JPA
│   │   │   │       ├── dto/             # Data Transfer Objects
│   │   │   │       ├── security/        # Configuration sécurité
│   │   │   │       └── config/          # Configuration Spring
│   │   │   └── resources/
│   │   │       ├── application.yml     # Configuration principale
│   │   │       ├── application-dev.yml # Configuration dev
│   │   │       └── db/migration/       # Scripts Flyway
│   │   └── test/           # Tests
│   ├── pom.xml             # Configuration Maven
│   └── Dockerfile
├── frontend/               # Application Angular
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/       # Services, guards, models
│   │   │   ├── features/   # Composants fonctionnels
│   │   │   ├── shared/     # Composants réutilisables
│   │   │   └── layout/     # Layouts
│   │   └── assets/        # Images, styles
│   ├── angular.json
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml      # Configuration Docker
├── .env.example           # Variables d'environnement exemple
└── README.md              # Ce fichier
```

---

## 📚 API Documentation

### Swagger UI

Une fois le backend démarré, accédez à :

- **Swagger UI** : http://localhost:8080/swagger-ui.html
- **OpenAPI JSON** : http://localhost:8080/v3/api-docs

### Endpoints principaux

| Méthode | Endpoint                  | Description                 | Authentification |
| ------- | ------------------------- | --------------------------- | ---------------- |
| POST    | `/api/auth/register`      | Inscription                 | Non              |
| POST    | `/api/auth/login`         | Connexion                   | Non              |
| POST    | `/api/auth/logout`        | Déconnexion                 | Oui              |
| GET     | `/api/auth/me`            | Profil utilisateur connecté | Oui              |
| GET     | `/api/annonces`           | Liste des annonces          | Non              |
| POST    | `/api/annonces`           | Créer une annonce           | Étudiant         |
| GET     | `/api/categories`         | Liste des catégories        | Non              |
| GET     | `/api/admin/signalements` | Signalements (admin)        | Admin            |

---

## 🛠️ Dépannage

### Port déjà utilisé

Si le port 8080 ou 4200 est déjà utilisé :

```bash
# Sur Windows
netstat -ano | findstr :8080
taskkill /F /PID <PID>

# Sur Linux/Mac
lsof -ti:8080 | xargs kill -9
```

### Problèmes de connexion MySQL

Vérifiez que MySQL est démarré et que les identifiants dans `.env` sont corrects.

### Erreur de build frontend

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

---

## 📝 Licence

Ce projet est réalisé dans le cadre du cours de Gestion de Projet & Génie Logiciel à l'ENSIAD.

---

## 👥 Auteurs

Équipe de développement ENSIAD - Année universitaire 2024-2025
