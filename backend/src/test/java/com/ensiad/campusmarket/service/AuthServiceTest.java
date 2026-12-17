package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.dto.auth.LoginRequest;
import com.ensiad.campusmarket.dto.auth.RegisterRequest;
import com.ensiad.campusmarket.dto.auth.UtilisateurResponse;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.UtilisateurRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UtilisateurRepository utilisateurRepository;

    @Mock
    private EtudiantRepository etudiantRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private SecurityContextRepository securityContextRepository;

    @Mock
    private SessionRegistry sessionRegistry;

    @InjectMocks
    private AuthService authService;

    @Test
    void register_shouldEncodePasswordAndSaveEtudiant() {
        RegisterRequest request = new RegisterRequest(
                "Salma Bennani",
                "Salma.Bennani@ENSIAD.ma",
                "Passw0rd1",
                "Passw0rd1",
                "+212612345678",
                "Génie Logiciel",
                "2A"
        );

        when(utilisateurRepository.existsByEmailIgnoreCase("salma.bennani@ensiad.ma")).thenReturn(false);
        when(passwordEncoder.encode("Passw0rd1")).thenReturn("$2a$12$encodedHash");
        when(etudiantRepository.save(any(Etudiant.class))).thenAnswer(invocation -> {
            Etudiant e = invocation.getArgument(0);
            e.setId(42L);
            e.setDateInscription(Instant.now());
            return e;
        });

        UtilisateurResponse response = authService.register(request);

        ArgumentCaptor<Etudiant> captor = ArgumentCaptor.forClass(Etudiant.class);
        verify(etudiantRepository).save(captor.capture());
        assertThat(captor.getValue().getMotDePasse()).isEqualTo("$2a$12$encodedHash");
        assertThat(captor.getValue().getEmail()).isEqualTo("salma.bennani@ensiad.ma");
        assertThat(response.id()).isEqualTo(42L);
        assertThat(response.role()).isEqualTo("ROLE_ETUDIANT");
        assertThat(response.filiere()).isEqualTo("Génie Logiciel");
    }

    @Test
    void register_shouldRejectPasswordConfirmationMismatch() {
        RegisterRequest request = new RegisterRequest(
                "Salma", "salma@ensiad.ma", "Passw0rd1", "AutrePass1", "+212612345678", "GL", "2A"
        );

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(be.getFieldErrors()).extracting("field").containsExactly("confirmationMotDePasse");
                });
    }

    @Test
    void register_shouldRejectDuplicateEmailWithExactMessage() {
        RegisterRequest request = new RegisterRequest(
                "Salma", "salma@ensiad.ma", "Passw0rd1", "Passw0rd1", "+212612345678", "GL", "2A"
        );
        when(utilisateurRepository.existsByEmailIgnoreCase("salma@ensiad.ma")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(be.getMessage()).isEqualTo("Un compte existe déjà avec cette adresse");
                });
    }

    @Test
    void login_shouldReturnGenericMessageOnInvalidCredentials() {
        LoginRequest request = new LoginRequest("inconnu@ensiad.ma", "WrongPass1");
        when(authenticationManager.authenticate(any()))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        HttpServletRequest httpRequest = mock(HttpServletRequest.class);
        HttpServletResponse httpResponse = mock(HttpServletResponse.class);

        assertThatThrownBy(() -> authService.login(request, httpRequest, httpResponse))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                    assertThat(be.getMessage()).isEqualTo("E-mail ou mot de passe incorrect");
                });
        verify(securityContextRepository, never()).saveContext(any(), any(), any());
    }

    @Test
    void login_shouldRejectBannedUserWithoutCreatingSession() {
        LoginRequest request = new LoginRequest("banni@ensiad.ma", "Passw0rd1");
        Authentication auth = UsernamePasswordAuthenticationToken.authenticated("banni@ensiad.ma", null, java.util.List.of());
        when(authenticationManager.authenticate(any())).thenReturn(auth);

        Etudiant banned = new Etudiant();
        banned.setId(9L);
        banned.setEmail("banni@ensiad.ma");
        banned.setBanni(true);
        when(utilisateurRepository.findByEmailIgnoreCase("banni@ensiad.ma")).thenReturn(Optional.of(banned));

        HttpServletRequest httpRequest = mock(HttpServletRequest.class);
        HttpServletResponse httpResponse = mock(HttpServletResponse.class);
        when(httpRequest.getSession(false)).thenReturn(null);

        assertThatThrownBy(() -> authService.login(request, httpRequest, httpResponse))
                .isInstanceOf(BusinessException.class)
                .satisfies(ex -> {
                    BusinessException be = (BusinessException) ex;
                    assertThat(be.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
                    assertThat(be.getMessage()).isEqualTo("Compte suspendu");
                });

        verify(httpRequest, never()).getSession(true);
        verify(securityContextRepository, never()).saveContext(any(), any(), any());
    }

    @Test
    void logout_shouldInvalidateExistingSession() {
        HttpServletRequest httpRequest = mock(HttpServletRequest.class);
        HttpSession session = mock(HttpSession.class);
        when(httpRequest.getSession(false)).thenReturn(session);
        when(session.getId()).thenReturn("sess-123");

        authService.logout(httpRequest);

        verify(sessionRegistry).removeSessionInformation("sess-123");
        verify(session).invalidate();
    }
}
