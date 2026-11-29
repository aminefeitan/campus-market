import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UtilisateurResponse } from '../models/api.models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockEtudiant: UtilisateurResponse = {
    id: 1,
    nom: 'Salma Benali',
    email: 'salma@ensiad.ma',
    telephone: '+212612345678',
    role: 'ROLE_ETUDIANT',
    dateInscription: '2026-10-01T10:00:00Z',
    filiere: 'Génie Logiciel & SI',
    anneeScolaire: '2ème année',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AuthService],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait initialiser le jeton CSRF puis authentifier et stocker currentUser', () => {
    let result: UtilisateurResponse | undefined;
    service
      .login({ email: 'salma@ensiad.ma', motDePasse: 'Password123' })
      .subscribe((user) => (result = user));

    const csrfReq = httpMock.expectOne('/api/auth/csrf');
    expect(csrfReq.request.method).toBe('GET');
    csrfReq.flush({ token: 'abc-csrf' });

    const loginReq = httpMock.expectOne('/api/auth/login');
    expect(loginReq.request.method).toBe('POST');
    loginReq.flush(mockEtudiant);

    expect(result).toEqual(mockEtudiant);
    expect(service.currentUser()).toEqual(mockEtudiant);
    expect(service.isAuthenticated()).toBeTrue();
    expect(service.isEtudiant()).toBeTrue();
    expect(service.userInitials()).toBe('SB');
  });

  it('devrait réinitialiser currentUser lors de la déconnexion', () => {
    service.currentUser.set(mockEtudiant);
    expect(service.isAuthenticated()).toBeTrue();

    service.logout().subscribe();
    const logoutReq = httpMock.expectOne('/api/auth/logout');
    expect(logoutReq.request.method).toBe('POST');
    logoutReq.flush(null);

    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('devrait initialiser la session silencieusement même si /api/auth/me retourne 401', async () => {
    const promise = service.initSession();

    const csrfReq = httpMock.expectOne('/api/auth/csrf');
    csrfReq.flush({ token: 'csrf-1' });

    await Promise.resolve();
    const meReq = httpMock.expectOne('/api/auth/me');
    meReq.flush({ message: 'Non authentifié' }, { status: 401, statusText: 'Unauthorized' });

    await promise;
    expect(service.initialized()).toBeTrue();
    expect(service.currentUser()).toBeNull();
  });
});
