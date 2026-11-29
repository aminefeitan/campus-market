import { DOCUMENT } from '@angular/common';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { apiInterceptor } from './api.interceptor';

describe('apiInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;
  let authService: AuthService;
  let toastService: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        {
          provide: DOCUMENT,
          useValue: {
            cookie: 'XSRF-TOKEN=token-xsrf-123; CM_SESSION=abc',
            documentElement: document.documentElement,
          },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
    toastService = TestBed.inject(ToastService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait activer withCredentials et ajouter X-XSRF-TOKEN sur les requêtes mutantes', () => {
    http.post('/api/annonces', {}).subscribe();

    const req = httpMock.expectOne('/api/annonces');
    expect(req.request.withCredentials).toBeTrue();
    expect(req.request.headers.get('X-XSRF-TOKEN')).toBe('token-xsrf-123');
    req.flush({});
  });

  it('devrait vider la session et rediriger vers /connexion en cas de 403 COMPTE_SUSPENDU', () => {
    spyOn(router, 'navigate');
    spyOn(toastService, 'error');
    authService.currentUser.set({
      id: 1,
      nom: 'Test',
      email: 'test@ensiad.ma',
      telephone: '0600000000',
      role: 'ROLE_ETUDIANT',
      dateInscription: '2026-10-01T10:00:00Z',
      filiere: 'GL',
      anneeScolaire: '1ère année',
    });

    http.get('/api/profil').subscribe({ error: () => {} });

    const req = httpMock.expectOne('/api/profil');
    req.flush(
      {
        status: 403,
        code: 'COMPTE_SUSPENDU',
        message: 'Compte suspendu',
        fieldErrors: [],
      },
      { status: 403, statusText: 'Forbidden' }
    );

    expect(authService.currentUser()).toBeNull();
    expect(toastService.error).toHaveBeenCalledWith('Compte suspendu', 'Accès bloqué');
    expect(router.navigate).toHaveBeenCalledWith(['/connexion']);
  });
});
