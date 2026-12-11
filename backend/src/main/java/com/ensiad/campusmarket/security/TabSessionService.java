package com.ensiad.campusmarket.security;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TabSessionService {

    private final Map<String, Authentication> sessions = new ConcurrentHashMap<>();

    public String createSession(Authentication authentication) {
        String token = UUID.randomUUID().toString();
        sessions.put(token, authentication);
        return token;
    }

    public Authentication getAuthentication(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        return sessions.get(token);
    }

    public void removeSession(String token) {
        if (token != null && !token.isBlank()) {
            sessions.remove(token);
        }
    }

    public void invalidateUser(Long userId) {
        if (userId == null) {
            return;
        }
        sessions.entrySet().removeIf(entry -> {
            Object principal = entry.getValue().getPrincipal();
            return principal instanceof CustomUserDetails details && Objects.equals(details.getId(), userId);
        });
    }
}
