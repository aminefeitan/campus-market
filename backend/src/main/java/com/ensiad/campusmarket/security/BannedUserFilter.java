package com.ensiad.campusmarket.security;

import com.ensiad.campusmarket.dto.error.ApiErrorResponse;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Filtre exécuté sur chaque requête authentifiée pour bloquer immédiatement tout
 * utilisateur banni en invalidant sa session HTTP.
 */
@Component
public class BannedUserFilter extends OncePerRequestFilter {

    private final UtilisateurRepository utilisateurRepository;
    private final ObjectMapper objectMapper;

    public BannedUserFilter(UtilisateurRepository utilisateurRepository, ObjectMapper objectMapper) {
        this.utilisateurRepository = utilisateurRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null
                && authentication.isAuthenticated()
                && authentication.getPrincipal() instanceof CustomUserDetails principal) {

            boolean isBanned = utilisateurRepository.findBanniById(principal.getId()).orElse(true);
            if (isBanned) {
                HttpSession session = request.getSession(false);
                if (session != null) {
                    session.invalidate();
                }
                SecurityContextHolder.clearContext();

                response.setStatus(HttpStatus.FORBIDDEN.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                objectMapper.writeValue(
                        response.getWriter(),
                        ApiErrorResponse.of(HttpStatus.FORBIDDEN.value(), "COMPTE_SUSPENDU", "Compte suspendu")
                );
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
