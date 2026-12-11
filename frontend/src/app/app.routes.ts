import { Routes } from '@angular/router';
import { adminGuard, etudiantGuard } from './core/guards/admin.guard';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-page.component').then((m) => m.HomePageComponent),
    title: 'Accueil — CampusMarket ENSIASD',
  },
  {
    path: 'catalogue',
    loadComponent: () =>
      import('./features/catalogue/catalogue-page.component').then((m) => m.CataloguePageComponent),
    title: 'Catalogue — CampusMarket ENSIASD',
  },
  {
    path: 'favoris',
    loadComponent: () =>
      import('./features/favoris/favoris-page.component').then((m) => m.FavorisPageComponent),
    title: 'Mes favoris — CampusMarket ENSIASD',
  },
  {
    path: 'publier',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/annonces/annonce-form-page.component').then(
        (m) => m.AnnonceFormPageComponent
      ),
    title: 'Publier une annonce — CampusMarket ENSIASD',
  },
  {
    path: 'mes-annonces',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/annonces/mes-annonces-page.component').then(
        (m) => m.MesAnnoncesPageComponent
      ),
    title: 'Mes annonces — CampusMarket ENSIASD',
  },
  {
    path: 'dashboard',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-page.component').then(
        (m) => m.DashboardPageComponent
      ),
    title: 'Tableau de bord — CampusMarket ENSIASD',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-page.component').then((m) => m.AdminPageComponent),
    title: 'Modération & Admin — CampusMarket ENSIASD',
  },
  {
    path: 'annonces/:id/modifier',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/annonces/annonce-form-page.component').then(
        (m) => m.AnnonceFormPageComponent
      ),
    title: 'Modifier une annonce — CampusMarket ENSIASD',
  },
  {
    path: 'annonces/:id',
    loadComponent: () =>
      import('./features/annonces/annonce-detail-page.component').then(
        (m) => m.AnnonceDetailPageComponent
      ),
    title: 'Détail annonce — CampusMarket ENSIASD',
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
    title: 'Connexion — CampusMarket ENSIASD',
  },
  {
    path: 'inscription',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent),
    title: 'Inscription — CampusMarket ENSIASD',
  },
  {
    path: 'profil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profil/profil-page.component').then((m) => m.ProfilPageComponent),
    title: 'Mon profil — CampusMarket ENSIASD',
  },
  {
    path: 'acces-refuse',
    loadComponent: () =>
      import('./features/errors/forbidden-page.component').then((m) => m.ForbiddenPageComponent),
    title: 'Accès refusé — CampusMarket ENSIASD',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/not-found-page.component').then((m) => m.NotFoundPageComponent),
    title: 'Page introuvable — CampusMarket ENSIASD',
  },
];
