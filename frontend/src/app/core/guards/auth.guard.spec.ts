import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { adminGuard } from './admin.guard';
import { authGuard } from './auth.guard';

describe('Route Guards (authGuard & adminGuard)', () => {
  let authService: AuthService;
  const route = {} as ActivatedRouteSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    authService = TestBed.inject(AuthService);
    authService.initialized.set(true);
  });

  it('authGuard devrait rediriger vers /connexion avec returnUrl si non connecté', async () => {
    authService.currentUser.set(null);
    const state = { url: '/profil' } as RouterStateSnapshot;

    const result = await TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/connexion?returnUrl=%2Fprofil');
  });

  it('authGuard devrait autoriser accès si utilisateur connecté', async () => {
    authService.currentUser.set({
      id: 1,
      nom: 'Youssef',
      email: 'youssef@ensiad.ma',
      telephone: '0600000000',
      role: 'ROLE_ETUDIANT',
      dateInscription: '2026-10-01T10:00:00Z',
      filiere: 'GL',
      anneeScolaire: '2ème année',
    });
    const state = { url: '/profil' } as RouterStateSnapshot;

    const result = await TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(result).toBeTrue();
  });

  it('adminGuard devrait rediriger vers /acces-refuse pour un étudiant non-admin', async () => {
    authService.currentUser.set({
      id: 1,
      nom: 'Youssef',
      email: 'youssef@ensiad.ma',
      telephone: '0600000000',
      role: 'ROLE_ETUDIANT',
      dateInscription: '2026-10-01T10:00:00Z',
      filiere: 'GL',
      anneeScolaire: '2ème année',
    });
    const state = { url: '/admin' } as RouterStateSnapshot;

    const result = await TestBed.runInInjectionContext(() => adminGuard(route, state));
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/acces-refuse');
  });

  it('adminGuard devrait autoriser un administrateur', async () => {
    authService.currentUser.set({
      id: 99,
      nom: 'Admin ENSIAD',
      email: 'admin@ensiad.ma',
      telephone: '0600000001',
      role: 'ROLE_ADMIN',
      dateInscription: '2026-10-01T10:00:00Z',
      filiere: null,
      anneeScolaire: null,
    });
    const state = { url: '/admin' } as RouterStateSnapshot;

    const result = await TestBed.runInInjectionContext(() => adminGuard(route, state));
    expect(result).toBeTrue();
  });
});
