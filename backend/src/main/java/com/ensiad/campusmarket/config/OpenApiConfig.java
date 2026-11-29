package com.ensiad.campusmarket.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI campusMarketOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("CampusMarket ENSIAD API")
                        .version("1.0.0")
                        .description("API REST de la plateforme CampusMarket d'achat/vente entre étudiants ENSIAD.")
                        .contact(new Contact().name("Équipe CampusMarket ENSIAD")))
                .components(new Components()
                        .addSecuritySchemes("cookieAuth", new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.COOKIE)
                                .name("CM_SESSION")
                                .description("Session HTTP authentifiée via cookie HttpOnly CM_SESSION")));
    }
}
