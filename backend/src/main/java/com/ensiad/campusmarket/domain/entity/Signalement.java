package com.ensiad.campusmarket.domain.entity;

import com.ensiad.campusmarket.domain.enums.MotifSignalement;
import com.ensiad.campusmarket.domain.enums.StatutSignalement;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

@Entity
@Table(
        name = "signalement",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_signalement_auteur_annonce",
                columnNames = {"auteur_id", "annonce_id"}
        )
)
public class Signalement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "motif", nullable = false, length = 30)
    private MotifSignalement motif;

    @Column(name = "date_signalement", nullable = false, updatable = false)
    private Instant dateSignalement;

    @Column(name = "date_traitement")
    private Instant dateTraitement;

    @Enumerated(EnumType.STRING)
    @Column(name = "statut", nullable = false, length = 20)
    private StatutSignalement statut = StatutSignalement.OUVERT;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "auteur_id", nullable = false)
    private Etudiant auteur;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "annonce_id", nullable = false)
    private Annonce annonce;

    @PrePersist
    protected void onCreate() {
        if (this.dateSignalement == null) {
            this.dateSignalement = Instant.now();
        }
        if (this.statut == null) {
            this.statut = StatutSignalement.OUVERT;
        }
    }

    public void marquerTraite(Instant now) {
        this.statut = StatutSignalement.TRAITE;
        this.dateTraitement = now;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public MotifSignalement getMotif() {
        return motif;
    }

    public void setMotif(MotifSignalement motif) {
        this.motif = motif;
    }

    public Instant getDateSignalement() {
        return dateSignalement;
    }

    public void setDateSignalement(Instant dateSignalement) {
        this.dateSignalement = dateSignalement;
    }

    public Instant getDateTraitement() {
        return dateTraitement;
    }

    public void setDateTraitement(Instant dateTraitement) {
        this.dateTraitement = dateTraitement;
    }

    public StatutSignalement getStatut() {
        return statut;
    }

    public void setStatut(StatutSignalement statut) {
        this.statut = statut;
    }

    public Etudiant getAuteur() {
        return auteur;
    }

    public void setAuteur(Etudiant auteur) {
        this.auteur = auteur;
    }

    public Annonce getAnnonce() {
        return annonce;
    }

    public void setAnnonce(Annonce annonce) {
        this.annonce = annonce;
    }
}
