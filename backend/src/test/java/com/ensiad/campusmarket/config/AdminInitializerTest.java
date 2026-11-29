package com.ensiad.campusmarket.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementCreator;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminInitializerTest {

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void run_shouldSkipWhenEnvVariablesMissing() {
        AdminInitializer initializer = new AdminInitializer(
                jdbcTemplate, passwordEncoder, "Admin", "", "", "+212600000000"
        );

        initializer.run();

        verify(jdbcTemplate, never()).queryForObject(anyString(), eq(Integer.class), anyString());
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    void run_shouldBeIdempotentWhenAdminAlreadyExists() {
        when(jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM utilisateur WHERE email = ?",
                Integer.class,
                "admin@ensiad.ma"
        )).thenReturn(1);

        AdminInitializer initializer = new AdminInitializer(
                jdbcTemplate, passwordEncoder, "Admin", "ADMIN@ENSIAD.MA", "Secret123!", "+212600000000"
        );

        initializer.run();

        verify(passwordEncoder, never()).encode(anyString());
        verify(jdbcTemplate, never()).update(any(PreparedStatementCreator.class), any(KeyHolder.class));
    }
}
