import { Routes } from '@angular/router';
import { adminGuard, etudiantGuard } from './core/guards/admin.guard';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-page.component').then((m) => m.HomePageComponent),
    title: 'Accueil — CampusMarket ENSIAD',
  },
  {
    path: 'catalogue',
    loadComponent: () =>
      import('./features/catalogue/catalogue-page.component').then((m) => m.CataloguePageComponent),
    title: 'Catalogue — CampusMarket ENSIAD',
  },
  {
    path: 'publier',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/annonces/annonce-form-page.component').then(
        (m) => m.AnnonceFormPageComponent
      ),
    title: 'Publier une annonce — CampusMarket ENSIAD',
  },
  {
    path: 'mes-annonces',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/annonces/mes-annonces-page.component').then(
        (m) => m.MesAnnoncesPageComponent
      ),
    title: 'Mes annonces — CampusMarket ENSIAD',
  },
  {
    path: 'dashboard',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-page.component').then(
        (m) => m.DashboardPageComponent
      ),
    title: 'Tableau de bord — CampusMarket ENSIAD',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-page.component').then((m) => m.AdminPageComponent),
    title: 'Modération & Admin — CampusMarket ENSIAD',
  },
  {
    path: 'annonces/:id/modifier',
    canActivate: [etudiantGuard],
    loadComponent: () =>
      import('./features/annonces/annonce-form-page.component').then(
        (m) => m.AnnonceFormPageComponent
      ),
    title: 'Modifier une annonce — CampusMarket ENSIAD',
  },
  {
    path: 'annonces/:id',
    loadComponent: () =>
      import('./features/annonces/annonce-detail-page.component').then(
        (m) => m.AnnonceDetailPageComponent
      ),
    title: 'Détail annonce — CampusMarket ENSIAD',
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
    title: 'Connexion — CampusMarket ENSIAD',
  },
  {
    path: 'inscription',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent),
    title: 'Inscription — CampusMarket ENSIAD',
  },
  {
    path: 'profil',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profil/profil-page.component').then((m) => m.ProfilPageComponent),
    title: 'Mon profil — CampusMarket ENSIAD',
  },
  {
    path: 'acces-refuse',
    loadComponent: () =>
      import('./features/errors/forbidden-page.component').then((m) => m.ForbiddenPageComponent),
    title: 'Accès refusé — CampusMarket ENSIAD',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/not-found-page.component').then((m) => m.NotFoundPageComponent),
    title: 'Page introuvable — CampusMarket ENSIAD',
  },
];
