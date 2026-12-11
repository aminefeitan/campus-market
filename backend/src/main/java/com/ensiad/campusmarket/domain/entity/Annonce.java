package com.ensiad.campusmarket.domain.entity;

import com.ensiad.campusmarket.domain.enums.EtatAnnonce;
import com.ensiad.campusmarket.domain.enums.EtatProduit;
import com.ensiad.campusmarket.domain.enums.StatutModeration;
import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "annonce")
public class Annonce {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "titre", nullable = false, length = 100)
    private String titre;

    @Column(name = "description", nullable = false, length = 2000)
    private String description;

    @Column(name = "prix", nullable = false, precision = 10, scale = 2)
    private BigDecimal prix;

    @Column(name = "date_publication", nullable = false, updatable = false)
    private Instant datePublication;

    @Column(name = "date_vente")
    private Instant dateVente;

    @Enumerated(EnumType.STRING)
    @Column(name = "etat", nullable = false, length = 20)
    private EtatAnnonce etat = EtatAnnonce.DISPONIBLE;

    @Enumerated(EnumType.STRING)
    @Column(name = "etat_produit", nullable = false, length = 20)
    private EtatProduit etatProduit = EtatProduit.BON_ETAT;

    @Column(name = "nombre_vues", nullable = false)
    private long nombreVues = 0L;

    @Enumerated(EnumType.STRING)
    @Column(name = "statut_moderation", nullable = false, length = 20)
    private StatutModeration statutModeration = StatutModeration.EN_ATTENTE;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vendeur_id", nullable = false)
    private Etudiant vendeur;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categorie_id", nullable = false)
    private Categorie categorie;

    @OneToMany(mappedBy = "annonce", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordre ASC")
    private List<Photo> photos = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        if (this.datePublication == null) {
            this.datePublication = Instant.now();
        }
        if (this.etat == null) {
            this.etat = EtatAnnonce.DISPONIBLE;
        }
        if (this.etatProduit == null) {
            this.etatProduit = EtatProduit.BON_ETAT;
        }
        if (this.statutModeration == null) {
            this.statutModeration = StatutModeration.EN_ATTENTE;
        }
    }

    public void replacePhotos(List<Photo> newPhotos) {
        this.photos.clear();
        for (Photo photo : newPhotos) {
            photo.setAnnonce(this);
            this.photos.add(photo);
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrix() {
        return prix;
    }

    public void setPrix(BigDecimal prix) {
        this.prix = prix;
    }

    public Instant getDatePublication() {
        return datePublication;
    }

    public void setDatePublication(Instant datePublication) {
        this.datePublication = datePublication;
    }

    public Instant getDateVente() {
        return dateVente;
    }

    public void setDateVente(Instant dateVente) {
        this.dateVente = dateVente;
    }

    public EtatAnnonce getEtat() {
        return etat;
    }

    public void setEtat(EtatAnnonce etat) {
        this.etat = etat;
    }

    public StatutModeration getStatutModeration() {
        return statutModeration;
    }

    public void setStatutModeration(StatutModeration statutModeration) {
        this.statutModeration = statutModeration;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    public Etudiant getVendeur() {
        return vendeur;
    }

    public void setVendeur(Etudiant vendeur) {
        this.vendeur = vendeur;
    }

    public Categorie getCategorie() {
        return categorie;
    }

    public void setCategorie(Categorie categorie) {
        this.categorie = categorie;
    }

    public List<Photo> getPhotos() {
        return photos;
    }

    public void setPhotos(List<Photo> photos) {
        this.photos = photos;
    }

    public EtatProduit getEtatProduit() {
        return etatProduit;
    }

    public void setEtatProduit(EtatProduit etatProduit) {
        this.etatProduit = etatProduit;
    }

    public long getNombreVues() {
        return nombreVues;
    }

    public void setNombreVues(long nombreVues) {
        this.nombreVues = nombreVues;
    }
}
