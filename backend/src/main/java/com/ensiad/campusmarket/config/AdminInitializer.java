package com.ensiad.campusmarket.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.Map;
import java.util.Objects;

/**
 * Initialise le compte administrateur de manière idempotente au démarrage
 * à partir des variables d'environnement ADMIN_EMAIL et ADMIN_PASSWORD.
 */
@Component
@Order(1)
public class AdminInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;
    private final String adminNom;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminTelephone;

    public AdminInitializer(
            JdbcTemplate jdbcTemplate,
            PasswordEncoder passwordEncoder,
            @Value("${campusmarket.admin.nom:Administrateur ENSIAD}") String adminNom,
            @Value("${campusmarket.admin.email:}") String adminEmail,
            @Value("${campusmarket.admin.password:}") String adminPassword,
            @Value("${campusmarket.admin.telephone:+212600000000}") String adminTelephone) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
        this.adminNom = adminNom;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminTelephone = adminTelephone;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("Variables ADMIN_EMAIL ou ADMIN_PASSWORD non définies : aucun administrateur initial créé.");
            return;
        }

        String normalizedEmail = adminEmail.trim().toLowerCase();
        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM utilisateur WHERE email = ?",
                Integer.class,
                normalizedEmail
        );

        if (existing != null && existing > 0) {
            log.debug("Compte administrateur déjà présent pour {}", normalizedEmail);
            return;
        }

        String encodedPassword = passwordEncoder.encode(adminPassword);
        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbcTemplate.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                    "INSERT INTO utilisateur (nom, email, mot_de_passe, telephone, banni) VALUES (?, ?, ?, ?, false)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, adminNom);
            ps.setString(2, normalizedEmail);
            ps.setString(3, encodedPassword);
            ps.setString(4, adminTelephone);
            return ps;
        }, keyHolder);

        Long generatedId = null;
        if (keyHolder.getKeyList().size() == 1) {
            Map<String, Object> keys = keyHolder.getKeys();
            if (keys != null && keys.containsKey("id")) {
                generatedId = ((Number) keys.get("id")).longValue();
            } else if (keys != null && keys.containsKey("ID")) {
                generatedId = ((Number) keys.get("ID")).longValue();
            }
        }
        if (generatedId == null && keyHolder.getKey() != null) {
            generatedId = keyHolder.getKey().longValue();
        }
        if (generatedId == null) {
            generatedId = jdbcTemplate.queryForObject(
                    "SELECT id FROM utilisateur WHERE email = ?",
                    Long.class,
                    normalizedEmail
            );
        }
        Objects.requireNonNull(generatedId, "Impossible de récupérer l'id de l'administrateur créé");
        jdbcTemplate.update("INSERT INTO administrateur (id) VALUES (?)", generatedId);

        log.info("Compte administrateur initial créé avec succès pour {}", normalizedEmail);
    }
}
