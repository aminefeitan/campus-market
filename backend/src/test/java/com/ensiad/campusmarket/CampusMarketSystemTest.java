package com.ensiad.campusmarket;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import com.ensiad.campusmarket.dto.auth.RegisterRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class CampusMarketSystemTest {

    @Autowired
    private TestRestTemplate http;

    @Test
    void registrationWorksOverHttpWithoutCsrf() {
        String email = "system-" + System.nanoTime() + "@ensiad.ma";
        RegisterRequest request = new RegisterRequest(
                "System Test",
                email,
                "SystemPass123",
                "SystemPass123",
                "+212600001111",
                "GL",
                "2A"
        );

        ResponseEntity<JsonNode> response = http.postForEntity("/api/auth/register", request, JsonNode.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().path("email").asText()).isEqualTo(email);
        assertThat(response.getBody().path("role").asText()).isEqualTo("ROLE_ETUDIANT");
        assertThat(response.getBody().has("motDePasse")).isFalse();
    }
}
