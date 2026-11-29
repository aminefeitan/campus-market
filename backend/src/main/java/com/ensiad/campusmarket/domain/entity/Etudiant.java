package com.ensiad.campusmarket.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "etudiant")
public class Etudiant extends Utilisateur {

    @Column(name = "filiere", nullable = false, length = 80)
    private String filiere;

    @Column(name = "annee_scolaire", nullable = false, length = 30)
    private String anneeScolaire;

    @Override
    public String getRole() {
        return "ROLE_ETUDIANT";
    }

    public String getFiliere() {
        return filiere;
    }

    public void setFiliere(String filiere) {
        this.filiere = filiere;
    }

    public String getAnneeScolaire() {
        return anneeScolaire;
    }

    public void setAnneeScolaire(String anneeScolaire) {
        this.anneeScolaire = anneeScolaire;
    }
}
