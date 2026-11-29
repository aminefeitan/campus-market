package com.ensiad.campusmarket.service;

import com.ensiad.campusmarket.domain.entity.Annonce;
import com.ensiad.campusmarket.domain.entity.Etudiant;
import com.ensiad.campusmarket.domain.entity.Signalement;
import com.ensiad.campusmarket.domain.enums.DecisionModeration;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import com.ensiad.campusmarket.dto.annonce.AnnonceResponse;
import com.ensiad.campusmarket.dto.moderation.SignalementAdminResponse;
import com.ensiad.campusmarket.exception.BusinessException;
import com.ensiad.campusmarket.repository.AnnonceRepository;
import com.ensiad.campusmarket.repository.EtudiantRepository;
import com.ensiad.campusmarket.repository.SignalementRepository;
import com.ensiad.campusmarket.security.CustomUserDetails;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Service
public class ModerationService {

    private final SignalementRepository signalementRepository;
    private final AnnonceRepository annonceRepository;
    private final EtudiantRepository etudiantRepository;
    private final SessionRegistry sessionRegistry;

    public ModerationService(
            SignalementRepository signalementRepository,
            AnnonceRepository annonceRepository,
            EtudiantRepository etudiantRepository,
            SessionRegistry sessionRegistry) {
        this.signalementRepository = signalementRepository;
        this.annonceRepository = annonceRepository;
        this.etudiantRepository = etudiantRepository;
        this.sessionRegistry = sessionRegistry;
    }

    @Transactional(readOnly = true)
    public List<SignalementAdminResponse> listSignalements(StatutSignalement statut) {
        List<Signalement> signalements = (statut == null)
                ? signalementRepository.findAllByOrderByDateSignalementDesc()
                : signalementRepository.findByStatutOrderByDateSignalementDesc(statut);
        return signalements.stream().map(SignalementAdminResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<AnnonceResponse> listAnnoncesParStatut(StatutModeration statut) {
        StatutModeration cible = statut != null ? statut : StatutModeration.EN_ATTENTE;
        return annonceRepository.findByStatutModerationOrderByDatePublicationDesc(cible)
                .stream()
                .map(AnnonceResponse::from)
                .toList();
    }

    /**
     * Traite un signalement en une seule transaction atomique :
     * annonce + utilisateur (si BANNIR) + tous les signalements ouverts concernés.
     */
    @Transactional
    public SignalementAdminResponse deciderSurSignalement(Long signalementId, DecisionModeration decision) {
        Signalement signalement = signalementRepository.findWithDetailsById(signalementId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "SIGNALEMENT_INTROUVABLE",
                        "Signalement introuvable."
                ));

        if (signalement.getStatut() == StatutSignalement.TRAITE) {
            throw new BusinessException(
                    HttpStatus.CONFLICT,
                    "SIGNALEMENT_DEJA_TRAITE",
                    "Ce signalement a déjà été traité."
            );
        }

        Instant now = Instant.now();
        Annonce annonce = signalement.getAnnonce();
        Etudiant vendeur = annonce.getVendeur();

        appliquerDecision(annonce, vendeur, decision, now);

        signalementRepository.flush();
        annonceRepository.flush();

        if (decision == DecisionModeration.BANNIR) {
            invaliderSessionsUtilisateur(vendeur.getId());
        }

        return SignalementAdminResponse.from(signalement);
    }

    @Transactional
    public AnnonceResponse deciderSurAnnonce(Long annonceId, DecisionModeration decision) {
        Annonce annonce = annonceRepository.findWithDetailsById(annonceId)
                .orElseThrow(() -> new BusinessException(
                        HttpStatus.NOT_FOUND,
                        "ANNONCE_INTROUVABLE",
                        "Annonce introuvable."
                ));

        Instant now = Instant.now();
        Etudiant vendeur = annonce.getVendeur();
        appliquerDecision(annonce, vendeur, decision, now);

        signalementRepository.flush();
        annonceRepository.flush();

        if (decision == DecisionModeration.BANNIR) {
            invaliderSessionsUtilisateur(vendeur.getId());
        }

        return AnnonceResponse.from(annonce);
    }

    private void appliquerDecision(
            Annonce annonce,
            Etudiant vendeur,
            DecisionModeration decision,
            Instant now) {
        switch (decision) {
            case VALIDER -> {
                annonce.setStatutModeration(StatutModeration.VALIDEE);
                annonceRepository.save(annonce);
                cloturerSignalements(signalementRepository.findByAnnonceIdAndStatut(
                        annonce.getId(), StatutSignalement.OUVERT), now);
            }
            case REJETER -> {
                annonce.setStatutModeration(StatutModeration.REJETEE);
                annonceRepository.save(annonce);
                cloturerSignalements(signalementRepository.findByAnnonceIdAndStatut(
                        annonce.getId(), StatutSignalement.OUVERT), now);
            }
            case BANNIR -> {
                vendeur.setBanni(true);
                etudiantRepository.save(vendeur);

                List<Annonce> annoncesVendeur = annonceRepository.findByVendeurIdOrderByDatePublicationDesc(vendeur.getId());
                for (Annonce a : annoncesVendeur) {
                    a.setStatutModeration(StatutModeration.REJETEE);
                }
                annonce.setStatutModeration(StatutModeration.REJETEE);
                annonceRepository.saveAll(annoncesVendeur);

                cloturerSignalements(signalementRepository.findByAnnonceVendeurIdAndStatut(
                        vendeur.getId(), StatutSignalement.OUVERT), now);
            }
        }
    }

    private void cloturerSignalements(List<Signalement> signalementsOuverts, Instant now) {
        for (Signalement s : signalementsOuverts) {
            s.marquerTraite(now);
        }
        signalementRepository.saveAll(signalementsOuverts);
    }

    private void invaliderSessionsUtilisateur(Long userId) {
        for (Object principal : sessionRegistry.getAllPrincipals()) {
            if (principal instanceof CustomUserDetails details && Objects.equals(details.getId(), userId)) {
                for (SessionInformation sessionInfo : sessionRegistry.getAllSessions(principal, false)) {
                    sessionInfo.expireNow();
                }
            }
        }
    }
}
