import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let fixture: ComponentFixture<LoginPageComponent>;
  let component: LoginPageComponent;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ returnUrl: '/profil' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPageComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('devrait rediriger vers returnUrl après une connexion réussie', () => {
    spyOn(router, 'navigateByUrl');
    authServiceSpy.login.and.returnValue(
      of({
        id: 1,
        nom: 'Amine',
        email: 'amine@ensiad.ma',
        telephone: '0611223344',
        role: 'ROLE_ETUDIANT',
        dateInscription: '2026-10-01T10:00:00Z',
        filiere: 'GL',
        anneeScolaire: '2ème année',
      })
    );

    component.form.setValue({ email: 'amine@ensiad.ma', motDePasse: 'Password123' });
    component.onSubmit();

    expect(authServiceSpy.login).toHaveBeenCalledWith({
      email: 'amine@ensiad.ma',
      motDePasse: 'Password123',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/profil');
  });

  it("devrait afficher le message d'erreur générique en cas d'échec 401", () => {
    authServiceSpy.login.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              status: 401,
              code: 'BAD_CREDENTIALS',
              message: 'E-mail ou mot de passe incorrect',
              fieldErrors: [],
            },
          })
      )
    );

    component.form.setValue({ email: 'amine@ensiad.ma', motDePasse: 'WrongPass1' });
    component.onSubmit();
    fixture.detectChanges();

    expect(component.bannerError()).toBe('E-mail ou mot de passe incorrect');
  });
});
