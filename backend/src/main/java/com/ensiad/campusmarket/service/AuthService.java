package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Utilisateur;
import com.ensiad.campusmarket.dto.auth.LoginRequest;
import com.ensiad.campusmarket.dto.auth.RegisterRequest;
import com.ensiad.campusmarket.dto.auth.UtilisateurResponse;
import com.ensiad.campusmarket.dto.error.FieldErrorDetail;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import com.ensiad.campusmarket.security.TabSessionService;
import com.ensiad.campusmarket.security.TabTokenAuthFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuthService {

    private final UtilisateurRepository utilisateurRepository;
    private final EtudiantRepository etudiantRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final SessionRegistry sessionRegistry;
    private final TabSessionService tabSessionService;

    public AuthService(
            UtilisateurRepository utilisateurRepository,
            EtudiantRepository etudiantRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            SessionRegistry sessionRegistry,
            TabSessionService tabSessionService) {
        this.utilisateurRepository = utilisateurRepository;
        this.etudiantRepository = etudiantRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.sessionRegistry = sessionRegistry;
        this.tabSessionService = tabSessionService;
    }

    @Transactional
    public UtilisateurResponse register(RegisterRequest request) {
        if (!request.motDePasse().equals(request.confirmationMotDePasse())) {
            throw new BusinessException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Les mots de passe ne correspondent pas.",
                    List.of(new FieldErrorDetail(
                            "confirmationMotDePasse",
                            "La confirmation doit être identique au mot de passe."
                    ))
            );
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        if (utilisateurRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "EMAIL_DEJA_UTILISE",
                    "Un compte existe déjà avec cette adresse",
                    List.of(new FieldErrorDetail("email", "Un compte existe déjà avec cette adresse"))
            );
        }

        Etudiant etudiant = new Etudiant();
        etudiant.setNom(request.nom().trim());
        etudiant.setEmail(normalizedEmail);
        etudiant.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        etudiant.setTelephone(request.telephone().trim());
        etudiant.setFiliere(request.filiere().trim());
        etudiant.setAnneeScolaire(request.anneeScolaire().trim());
        etudiant.setBanni(false);

        Etudiant saved = etudiantRepository.save(etudiant);
        return UtilisateurResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public UtilisateurResponse login(
            LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        String normalizedEmail = request.email().trim().toLowerCase();

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(normalizedEmail, request.motDePasse())
            );
        } catch (AuthenticationException ex) {
            throw new BusinessException(
                    HttpStatus.UNAUTHORIZED,
                    "AUTH_INVALID_CREDENTIALS",
                    "E-mail ou mot de passe incorrect"
            );
        }

        Utilisateur utilisateur = utilisateurRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.UNAUTHORIZED,
                        "AUTH_INVALID_CREDENTIALS",
                        "E-mail ou mot de passe incorrect"
                ));

        if (utilisateur.isBanni()) {
            SecurityContextHolder.clearContext();
            HttpSession existingSession = httpRequest.getSession(false);
            if (existingSession != null) {
                existingSession.invalidate();
            }
            throw new BusinessException(
                    HttpStatus.FORBIDDEN,
                    "COMPTE_SUSPENDU",
                    "Compte suspendu"
            );
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            sessionRegistry.registerNewSession(session.getId(), authentication.getPrincipal());
        }

        String tabToken = tabSessionService.createSession(authentication);
        httpResponse.setHeader(TabTokenAuthFilter.TAB_TOKEN_HEADER, tabToken);

        return UtilisateurResponse.from(utilisateur);
    }

    public void logout(HttpServletRequest httpRequest) {
        String tabToken = httpRequest.getHeader(TabTokenAuthFilter.TAB_TOKEN_HEADER);
        if (tabToken != null && !tabToken.isBlank()) {
            tabSessionService.removeSession(tabToken);
            SecurityContextHolder.clearContext();
            return;
        }
        HttpSession session = httpRequest.getSession(false);
        if (session != null) {
            sessionRegistry.removeSessionInformation(session.getId());
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    @Transactional(readOnly = true)
    public UtilisateurResponse getCurrentUser(Long userId) {
        Utilisateur utilisateur = utilisateurRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.UNAUTHORIZED,
                        "UNAUTHORIZED",
                        "Authentification requise."
                ));
        return UtilisateurResponse.from(utilisateur);
    }
}
