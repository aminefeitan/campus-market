package com.ensiad.campusmarket.config;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Categorie;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Photo;
import com.ensiad.campusmarket.domain.entity.Reservation;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.CategorieRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.ReservationRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.ensiad.campusmarket.service.PhotoStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.CRC32;
import java.util.zip.DeflaterOutputStream;

/**
 * Jeu de données de démonstration réaliste et idempotent pour le profil dev :
 * 10 étudiants, 30 annonces multi-catégories avec photos PNG générées,
 * réservations et signalements ouverts/traités.
 */
@Component
@Profile("dev")
@Order(2)
@ConditionalOnProperty(name = "campusmarket.demo.seed", havingValue = "true", matchIfMissing = true)
public class DemoDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);

    private final EtudiantRepository etudiantRepository;
    private final CategorieRepository categorieRepository;
    private final AnnonceRepository annonceRepository;
    private final ReservationRepository reservationRepository;
    private final SignalementRepository signalementRepository;
    private final PhotoStorageService photoStorageService;
    private final PasswordEncoder passwordEncoder;
    private final String defaultStudentPassword;

    public DemoDataInitializer(
            EtudiantRepository etudiantRepository,
            CategorieRepository categorieRepository,
            AnnonceRepository annonceRepository,
            ReservationRepository reservationRepository,
            SignalementRepository signalementRepository,
            PhotoStorageService photoStorageService,
            PasswordEncoder passwordEncoder,
            @Value("${campusmarket.demo.student-password:CampusDemo2026!}") String defaultStudentPassword) {
        this.etudiantRepository = etudiantRepository;
        this.categorieRepository = categorieRepository;
        this.annonceRepository = annonceRepository;
        this.reservationRepository = reservationRepository;
        this.signalementRepository = signalementRepository;
        this.photoStorageService = photoStorageService;
        this.passwordEncoder = passwordEncoder;
        this.defaultStudentPassword = defaultStudentPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (etudiantRepository.count() > 0 || annonceRepository.count() > 0) {
            log.debug("Jeu de données de démonstration déjà présent : initialisation ignorée.");
            return;
        }

        Map<String, Categorie> categoriesByLibelle = new HashMap<>();
        for (Categorie categorie : categorieRepository.findAll()) {
            categoriesByLibelle.put(categorie.getLibelle(), categorie);
        }
        if (categoriesByLibelle.isEmpty()) {
            log.warn("Aucune catégorie trouvée en base : impossible d'injecter les données de démonstration.");
            return;
        }

        Instant now = Instant.now();
        String encodedPwd = passwordEncoder.encode(defaultStudentPassword);
        List<Etudiant> students = createDemoStudents(now, encodedPwd);
        List<Annonce> annonces = createDemoAnnonces(now, students, categoriesByLibelle);
        createDemoReservations(now, students, annonces);
        createDemoSignalements(now, students, annonces);

        log.info(
                "Données de démonstration initialisées : {} étudiants, {} annonces.",
                students.size(),
                annonces.size()
        );
    }

    private List<Etudiant> createDemoStudents(Instant now, String encodedPwd) {
        List<StudentSeed> seeds = List.of(
                new StudentSeed("Salma Benali", "salma.benali@ensiad.ma", "+212612345001", "Génie Logiciel & SI", "2ème année", 140, false),
                new StudentSeed("Youssef Alami", "youssef.alami@ensiad.ma", "+212612345002", "Data Science & IA", "3ème année", 125, false),
                new StudentSeed("Nadia Chraibi", "nadia.chraibi@ensiad.ma", "+212612345003", "Cybersécurité & Réseaux", "2ème année", 102, false),
                new StudentSeed("Karim Idrissi", "karim.idrissi@ensiad.ma", "+212612345004", "Systèmes Embarqués", "1ère année", 88, false),
                new StudentSeed("Imane Tazi", "imane.tazi@ensiad.ma", "+212612345005", "Management & Systèmes", "3ème année", 74, false),
                new StudentSeed("Hamza Berrada", "hamza.berrada@ensiad.ma", "+212612345006", "Génie Logiciel & SI", "1ère année", 56, false),
                new StudentSeed("Kenza El Fassi", "kenza.elfassi@ensiad.ma", "+212612345007", "Data Science & IA", "2ème année", 40, false),
                new StudentSeed("Omar Mansouri", "omar.mansouri@ensiad.ma", "+212612345008", "Cybersécurité & Réseaux", "Master / Mastère", 25, false),
                new StudentSeed("Rania Kettani", "rania.kettani@ensiad.ma", "+212612345009", "Classes Préparatoires / Tronc Commun", "1ère année", 12, false),
                new StudentSeed("Mehdi Ziani", "compte.suspendu@ensiad.ma", "+212612345010", "Génie Logiciel & SI", "2ème année", 95, true)
        );

        List<Etudiant> saved = new ArrayList<>(seeds.size());
        for (StudentSeed seed : seeds) {
            Etudiant etudiant = new Etudiant();
            etudiant.setNom(seed.nom());
            etudiant.setEmail(seed.email());
            etudiant.setMotDePasse(encodedPwd);
            etudiant.setTelephone(seed.telephone());
            etudiant.setFiliere(seed.filiere());
            etudiant.setAnneeScolaire(seed.anneeScolaire());
            etudiant.setDateInscription(now.minus(seed.daysAgo(), ChronoUnit.DAYS));
            etudiant.setBanni(seed.banni());
            saved.add(etudiantRepository.save(etudiant));
        }
        return saved;
    }

    private List<Annonce> createDemoAnnonces(
            Instant now,
            List<Etudiant> students,
            Map<String, Categorie> categories) {

        List<AnnonceSeed> seeds = List.of(
                // 20 annonces DISPONIBLE + VALIDEE (2 pages complètes dans le catalogue)
                new AnnonceSeed("Clean Code — Robert C. Martin (VF)", "Livre incontournable pour le module Génie Logiciel. Aucune annotation, couverture impeccable.", "140.00", "Livres", 0, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 1, null, 2),
                new AnnonceSeed("Calculatrice TI-83 Premium CE", "Calculatrice graphique couleur en parfait état avec câble USB et coque de protection.", "480.00", "Calculatrices", 1, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 2, null, 2),
                new AnnonceSeed("Écran Dell 24 pouces Full HD IPS", "Moniteur 24'' 1080p sans pixel mort, idéal pour coder au studio ou en résidence.", "850.00", "Électronique", 2, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 3, null, 2),
                new AnnonceSeed("Casque Sony WH-CH720N Bluetooth", "Réduction de bruit active, autonomie 35h. Fourni avec câble jack et pochette.", "620.00", "Électronique", 3, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 4, null, 2),
                new AnnonceSeed("Pack Arduino Uno + Capteurs IoT", "Kit complet pour TP Systèmes Embarqués : carte Uno, breadboard, câbles Dupont et 12 capteurs.", "210.00", "Électronique", 4, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 5, null, 2),
                new AnnonceSeed("Sweat à capuche ENSIAD Taille M", "Sweat officiel promotion précédente, coton épais, porté deux fois seulement.", "130.00", "Vêtements", 5, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 6, null, 1),
                new AnnonceSeed("Bureau pliant compact étudiant 100cm", "Bureau léger et robuste, se plie en 10 secondes. À récupérer près de l'entrée nord.", "290.00", "Mobilier", 6, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 7, null, 2),
                new AnnonceSeed("Lot 6 cahiers Oxford A4 grands carreaux", "Cahiers neufs 180 pages encore sous blister, idéal pour début de semestre.", "75.00", "Fournitures", 7, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 8, null, 1),
                new AnnonceSeed("Algorithmique — Thomas Cormen 3e éd.", "Ouvrage de référence pour les cours de structures de données et graphes.", "260.00", "Livres", 1, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 9, null, 1),
                new AnnonceSeed("Casio FX-991EX ClassWiz scientifique", "Calculatrice scientifique avancée pour examens sans mode graphique, état neuf.", "180.00", "Calculatrices", 8, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 10, null, 1),
                new AnnonceSeed("Clavier mécanique Keychron K2 AZERTY", "Switchs Brown silencieux, rétroéclairage blanc, connexion filaire ou Bluetooth.", "540.00", "Électronique", 0, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 11, null, 2),
                new AnnonceSeed("Chaise de bureau ergonomique maille", "Assise réglable en hauteur avec soutien lombaire, très confortable pour réviser.", "420.00", "Mobilier", 2, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 12, null, 2),
                new AnnonceSeed("Sac à dos PC 15.6'' étanche Targus", "Multiples compartiments rembourrés et port USB externe, fermeture impeccable.", "160.00", "Autre", 3, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 14, null, 1),
                new AnnonceSeed("Design Patterns — Tête la première", "Version française très pédagogique pour comprendre les patrons objet en Java.", "155.00", "Livres", 0, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 16, null, 1),
                new AnnonceSeed("Souris Logitech MX Master 3S", "Souris ergonomique multi-appareils, capteur haute précision, boîte d'origine incluse.", "490.00", "Électronique", 4, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 18, null, 2),
                new AnnonceSeed("Lampe de bureau LED tactile USB", "3 niveaux de luminosité et bras flexible, parfaite pour les révisions nocturnes.", "95.00", "Mobilier", 5, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 20, null, 1),
                new AnnonceSeed("Blouse de laboratoire coton taille L", "Blouse blanche réglementaire propre et repassée, utilisée un seul semestre.", "65.00", "Vêtements", 6, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 22, null, 1),
                new AnnonceSeed("Support PC portable aluminium pliable", "Améliore la posture et le refroidissement de votre laptop sur le bureau.", "85.00", "Fournitures", 7, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 24, null, 1),
                new AnnonceSeed("Raspberry Pi 4 Model B 4Go + Boîtier", "Vendu avec alimentation officielle USB-C et carte microSD 32 Go prête à l'emploi.", "430.00", "Électronique", 3, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 26, null, 2),
                new AnnonceSeed("Tapis de souris XXL 90x40cm sobre", "Tapis noir cousu sur les bords, surface fluide pour clavier et souris.", "55.00", "Autre", 8, EtatAnnonce.DISPONIBLE, StatutModeration.VALIDEE, 28, null, 1),

                // 3 annonces RESERVEE + VALIDEE
                new AnnonceSeed("Disque SSD externe Samsung T7 1To", "Très rapide en USB 3.2, idéal pour sauvegarder vos machines virtuelles et projets.", "590.00", "Électronique", 1, EtatAnnonce.RESERVEE, StatutModeration.VALIDEE, 15, null, 1),
                new AnnonceSeed("Spring Boot in Action + Notes cours", "Manuel Spring complet accompagné d'un recueil de fiches récapitulatives.", "120.00", "Livres", 2, EtatAnnonce.RESERVEE, StatutModeration.VALIDEE, 19, null, 1),
                new AnnonceSeed("Calculatrice HP Prime Graphing", "Écran tactile couleur, batterie longue durée et câble de charge inclus.", "640.00", "Calculatrices", 4, EtatAnnonce.RESERVEE, StatutModeration.VALIDEE, 21, null, 1),

                // 4 annonces VENDUE + VALIDEE réparties sur les derniers mois
                new AnnonceSeed("Tablette graphique Wacom Intuos S", "Utilisée pour prise de notes mathématiques, stylet avec 3 mines neuves.", "340.00", "Électronique", 0, EtatAnnonce.VENDUE, StatutModeration.VALIDEE, 35, 10, 1),
                new AnnonceSeed("Livre Bases de Données — Gardarin", "Cours complet SQL et modélisation relationnelle, parfait pour le S3.", "110.00", "Livres", 0, EtatAnnonce.VENDUE, StatutModeration.VALIDEE, 65, 42, 1),
                new AnnonceSeed("Mini réfrigérateur chambre 45L", "Silencieux et propre, très pratique en cité universitaire.", "680.00", "Mobilier", 1, EtatAnnonce.VENDUE, StatutModeration.VALIDEE, 95, 72, 1),
                new AnnonceSeed("Veste coupe-vent ENSIAD Taille L", "Imperméable léger bleu nuit, état proche du neuf.", "175.00", "Vêtements", 5, EtatAnnonce.VENDUE, StatutModeration.VALIDEE, 120, 105, 1),

                // 2 annonces EN_ATTENTE de modération
                new AnnonceSeed("Pack câbles HDMI + Adaptateur USB-C", "Hub 5-en-1 avec HDMI 4K, Ethernet Gigabit et 2 ports USB 3.0.", "145.00", "Électronique", 6, EtatAnnonce.DISPONIBLE, StatutModeration.EN_ATTENTE, 1, null, 1),
                new AnnonceSeed("Manuel Réseaux — Andrew Tanenbaum", "Édition récente pour la préparation aux TP réseaux et routage.", "190.00", "Livres", 7, EtatAnnonce.DISPONIBLE, StatutModeration.EN_ATTENTE, 2, null, 1),

                // 1 annonce REJETEE
                new AnnonceSeed("Annonce test non conforme à modérer", "Description générique ajoutée pour illustrer l'état rejeté en modération.", "99.00", "Autre", 9, EtatAnnonce.DISPONIBLE, StatutModeration.REJETEE, 30, null, 1)
        );

        List<Annonce> saved = new ArrayList<>(seeds.size());
        for (int i = 0; i < seeds.size(); i++) {
            AnnonceSeed seed = seeds.get(i);
            Categorie categorie = categories.getOrDefault(
                    seed.categorieLibelle(),
                    categories.values().iterator().next()
            );
            Etudiant vendeur = students.get(seed.vendeurIndex());

            Annonce annonce = new Annonce();
            annonce.setTitre(seed.titre());
            annonce.setDescription(seed.description());
            annonce.setPrix(new BigDecimal(seed.prix()));
            annonce.setCategorie(categorie);
            annonce.setVendeur(vendeur);
            annonce.setEtat(seed.etat());
            annonce.setStatutModeration(seed.statutModeration());
            annonce.setDatePublication(now.minus(seed.daysAgo(), ChronoUnit.DAYS));
            if (seed.soldDaysAgo() != null) {
                annonce.setDateVente(now.minus(seed.soldDaysAgo(), ChronoUnit.DAYS));
            }

            List<Photo> photos = new ArrayList<>(seed.photoCount());
            for (int p = 1; p <= seed.photoCount(); p++) {
                byte[] pngBytes = generateCategoryPng(categorie.getLibelle(), i + p);
                String url = photoStorageService.storeSeedPng(pngBytes);
                Photo photo = new Photo();
                photo.setOrdre(p);
                photo.setUrl(url);
                photos.add(photo);
            }
            annonce.replacePhotos(photos);
            saved.add(annonceRepository.save(annonce));
        }
        return saved;
    }

    private void createDemoReservations(Instant now, List<Etudiant> students, List<Annonce> annonces) {
        int buyerIdx = 0;
        for (Annonce annonce : annonces) {
            if (annonce.getEtat() == EtatAnnonce.RESERVEE) {
                Etudiant acheteur = students.get((buyerIdx + 5) % 8);
                if (acheteur.getId().equals(annonce.getVendeur().getId())) {
                    acheteur = students.get((buyerIdx + 6) % 8);
                }
                Reservation reservation = new Reservation();
                reservation.setAnnonce(annonce);
                reservation.setEtudiant(acheteur);
                reservation.setDateReservation(now.minus(1 + buyerIdx, ChronoUnit.DAYS));
                reservationRepository.save(reservation);
                buyerIdx++;
            }
        }
    }

    private void createDemoSignalements(Instant now, List<Etudiant> students, List<Annonce> annonces) {
        // 2 signalements OUVERT prêts pour la démo de modération admin
        Signalement s1 = new Signalement();
        s1.setAnnonce(annonces.get(2)); // Écran Dell
        s1.setAuteur(students.get(0));
        s1.setMotif(MotifSignalement.AUTRE);
        s1.setStatut(StatutSignalement.OUVERT);
        s1.setDateSignalement(now.minus(6, ChronoUnit.HOURS));
        signalementRepository.save(s1);

        Signalement s2 = new Signalement();
        s2.setAnnonce(annonces.get(12)); // Sac à dos
        s2.setAuteur(students.get(1));
        s2.setMotif(MotifSignalement.DOUBLON);
        s2.setStatut(StatutSignalement.OUVERT);
        s2.setDateSignalement(now.minus(3, ChronoUnit.HOURS));
        signalementRepository.save(s2);

        // 2 signalements TRAITE avec délai réaliste pour le KPI admin
        Signalement s3 = new Signalement();
        s3.setAnnonce(annonces.get(29)); // Annonce rejetée
        s3.setAuteur(students.get(2));
        s3.setMotif(MotifSignalement.CONTENU_INTERDIT);
        s3.setStatut(StatutSignalement.TRAITE);
        s3.setDateSignalement(now.minus(28, ChronoUnit.DAYS));
        s3.setDateTraitement(now.minus(28, ChronoUnit.DAYS).plus(4, ChronoUnit.HOURS));
        signalementRepository.save(s3);

        Signalement s4 = new Signalement();
        s4.setAnnonce(annonces.get(0));
        s4.setAuteur(students.get(4));
        s4.setMotif(MotifSignalement.ARNAQUE);
        s4.setStatut(StatutSignalement.TRAITE);
        s4.setDateSignalement(now.minus(10, ChronoUnit.DAYS));
        s4.setDateTraitement(now.minus(10, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS));
        signalementRepository.save(s4);
    }

    /**
     * Génère une image PNG RGB 320x240 valide en Java pur (sans dépendance AWT/X11)
     * afin de fonctionner sur les images Docker JRE Alpine headless.
     */
    private byte[] generateCategoryPng(String categoryLabel, int variant) {
        final int width = 320;
        final int height = 240;

        int[] baseRgb = switch (categoryLabel) {
            case "Livres" -> new int[]{79, 70, 229};         // Indigo
            case "Calculatrices" -> new int[]{16, 185, 129}; // Emerald
            case "Électronique" -> new int[]{37, 99, 235};   // Blue
            case "Fournitures" -> new int[]{245, 158, 11};   // Amber
            case "Vêtements" -> new int[]{139, 92, 246};     // Violet
            case "Mobilier" -> new int[]{20, 184, 166};      // Teal
            default -> new int[]{71, 85, 105};               // Slate
        };

        int shift = (variant % 3) * 18;
        int r0 = Math.min(255, baseRgb[0] + shift);
        int g0 = Math.min(255, baseRgb[1] + shift);
        int b0 = Math.min(255, baseRgb[2] + shift);

        try {
            ByteArrayOutputStream rawScanlines = new ByteArrayOutputStream(height * (1 + width * 3));
            for (int y = 0; y < height; y++) {
                rawScanlines.write(0); // filter type None
                double fy = (double) y / height;
                for (int x = 0; x < width; x++) {
                    double fx = (double) x / width;
                    boolean cardBorder = x >= 24 && x < width - 24 && y >= 24 && y < height - 24;
                    boolean accentBar = x >= 44 && x < width - 44 && y >= 104 && y < 136;

                    int r;
                    int g;
                    int b;
                    if (accentBar) {
                        r = 255;
                        g = 255;
                        b = 255;
                    } else if (cardBorder) {
                        r = (int) Math.min(255, r0 * (0.88 + 0.12 * fx));
                        g = (int) Math.min(255, g0 * (0.88 + 0.12 * fy));
                        b = (int) Math.min(255, b0 * (0.92 + 0.08 * fx));
                    } else {
                        r = (int) (r0 * 0.65 + 45 * fy);
                        g = (int) (g0 * 0.65 + 45 * fx);
                        b = (int) (b0 * 0.65 + 45 * fy);
                    }
                    rawScanlines.write(r);
                    rawScanlines.write(g);
                    rawScanlines.write(b);
                }
            }

            ByteArrayOutputStream compressed = new ByteArrayOutputStream();
            try (DeflaterOutputStream deflater = new DeflaterOutputStream(compressed)) {
                deflater.write(rawScanlines.toByteArray());
            }

            ByteArrayOutputStream png = new ByteArrayOutputStream();
            png.write(new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A});

            ByteArrayOutputStream ihdr = new ByteArrayOutputStream(13);
            DataOutputStream ihdrOut = new DataOutputStream(ihdr);
            ihdrOut.writeInt(width);
            ihdrOut.writeInt(height);
            ihdrOut.writeByte(8); // bit depth
            ihdrOut.writeByte(2); // color type RGB
            ihdrOut.writeByte(0); // compression
            ihdrOut.writeByte(0); // filter
            ihdrOut.writeByte(0); // interlace
            writePngChunk(png, "IHDR", ihdr.toByteArray());
            writePngChunk(png, "IDAT", compressed.toByteArray());
            writePngChunk(png, "IEND", new byte[0]);
            return png.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Erreur lors de la génération de l'image PNG de démonstration.", ex);
        }
    }

    private void writePngChunk(ByteArrayOutputStream out, String type, byte[] data) throws IOException {
        byte[] typeBytes = type.getBytes(StandardCharsets.US_ASCII);
        DataOutputStream dos = new DataOutputStream(out);
        dos.writeInt(data.length);
        dos.write(typeBytes);
        dos.write(data);

        CRC32 crc = new CRC32();
        crc.update(typeBytes);
        crc.update(data);
        dos.writeInt((int) crc.getValue());
    }

    private record StudentSeed(
            String nom,
            String email,
            String telephone,
            String filiere,
            String anneeScolaire,
            int daysAgo,
            boolean banni) {
    }

    private record AnnonceSeed(
            String titre,
            String description,
            String prix,
            String categorieLibelle,
            int vendeurIndex,
            EtatAnnonce etat,
            StatutModeration statutModeration,
            int daysAgo,
            Integer soldDaysAgo,
            int photoCount) {
    }
}
