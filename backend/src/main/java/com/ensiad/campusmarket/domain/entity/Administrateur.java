package com.ensiad.campusmarket.domain.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "administrateur")
public class Administrateur extends Utilisateur {

    @Override
    public String getRole() {
        return "ROLE_ADMIN";
    }
}
