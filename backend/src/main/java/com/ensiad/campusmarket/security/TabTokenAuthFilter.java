package com.ensiad.campusmarket.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class TabTokenAuthFilter extends OncePerRequestFilter {

    public static final String TAB_TOKEN_HEADER = "X-CM-Tab-Token";

    private final TabSessionService tabSessionService;

    public TabTokenAuthFilter(TabSessionService tabSessionService) {
        this.tabSessionService = tabSessionService;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {
        String token = request.getHeader(TAB_TOKEN_HEADER);
        if (token != null && !token.isBlank()) {
            Authentication auth = tabSessionService.getAuthentication(token);
            if (auth != null) {
                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(auth);
                SecurityContextHolder.setContext(context);
            }
        }
        filterChain.doFilter(request, response);
    }
}
