package com.ensiad.campusmarket;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CampusMarketPhase0IntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void contextLoads_andSeedsInitialAdminInDatabase() {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM utilisateur u INNER JOIN administrateur a ON u.id = a.id WHERE u.email = ?",
                Integer.class,
                "admin.test@ensiad.ma"
        );
        assertThat(count).isEqualTo(1);
    }

    @Test
    void openApiEndpoint_shouldBeAccessibleAndExposeMetadata() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("CampusMarket ENSIAD API"))
                .andExpect(jsonPath("$.components.securitySchemes.cookieAuth.name").value("CM_SESSION"));
    }

    @Test
    void protectedRoute_shouldRequireAuthenticationByDefault() throws Exception {
        mockMvc.perform(get("/api/profil"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }
}
