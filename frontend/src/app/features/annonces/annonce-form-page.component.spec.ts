import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AnnonceService } from '../../core/services/annonce.service';
import { AuthService } from '../../core/services/auth.service';
import { CatalogueService } from '../../core/services/catalogue.service';
import { AnnonceFormPageComponent } from './annonce-form-page.component';

describe('AnnonceFormPageComponent', () => {
  let fixture: ComponentFixture<AnnonceFormPageComponent>;
  let component: AnnonceFormPageComponent;
  let annonceServiceSpy: jasmine.SpyObj<AnnonceService>;
  let catalogueServiceSpy: jasmine.SpyObj<CatalogueService>;
  let router: Router;

  beforeEach(async () => {
    annonceServiceSpy = jasmine.createSpyObj<AnnonceService>('AnnonceService', [
      'createAnnonce',
      'updateAnnonce',
    ]);
    catalogueServiceSpy = jasmine.createSpyObj<CatalogueService>('CatalogueService', [
      'getCategories',
      'getAnnonceById',
    ]);
    catalogueServiceSpy.getCategories.and.returnValue(of([{ id: 1, libelle: 'Livres' }]));

    await TestBed.configureTestingModule({
      imports: [AnnonceFormPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AnnonceService, useValue: annonceServiceSpy },
        { provide: CatalogueService, useValue: catalogueServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
      ],
    }).compileComponents();

    const authService = TestBed.inject(AuthService);
    authService.initialized.set(true);
    authService.currentUser.set({
      id: 7,
      nom: 'Vendeur Test',
      email: 'vendeur@ensiad.ma',
      telephone: '0611223344',
      role: 'ROLE_ETUDIANT',
      dateInscription: '2026-10-01T10:00:00Z',
      filiere: 'GL',
      anneeScolaire: '2ème année',
    });

    fixture = TestBed.createComponent(AnnonceFormPageComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('devrait rejeter une photo dépassant 5 Mo et bloquer la création sans photo', () => {
    const bigFile = new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'trop-gros.jpg', {
      type: 'image/jpeg',
    });
    component.addFiles([bigFile]);

    expect(component.selectedPhotos().length).toBe(0);
    expect(component.photoError()).toContain('dépasse la limite autorisée de 5 Mo');

    component.form.setValue({
      titre: 'Calculatrice scientifique',
      categorieId: '1',
      prix: '150',
      description: 'Très bon état avec notice complète et pile neuve.',
    });
    component.onSubmit();

    expect(component.photoError()).toContain('au moins 1 photo');
    expect(annonceServiceSpy.createAnnonce).not.toHaveBeenCalled();
  });

  it('devrait conserver les valeurs saisies et mapper les fieldErrors en cas d’erreur serveur', () => {
    const validFile = new File(['img'], 'calc.jpg', { type: 'image/jpeg' });
    component.addFiles([validFile]);
    component.form.setValue({
      titre: 'Calculatrice TI-83',
      categorieId: '1',
      prix: '250',
      description: 'Très bon état général pour les cours de mathématiques.',
    });

    annonceServiceSpy.createAnnonce.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              status: 400,
              code: 'VALIDATION_ERROR',
              message: 'Données invalides.',
              fieldErrors: [{ field: 'titre', message: 'Titre refusé côté serveur.' }],
            },
          })
      )
    );

    component.onSubmit();

    expect(component.form.controls.titre.value).toBe('Calculatrice TI-83');
    expect(component.form.controls.titre.getError('server')).toBe('Titre refusé côté serveur.');
  });

  it('devrait rediriger vers /mes-annonces après publication réussie', () => {
    spyOn(router, 'navigate');
    const validFile = new File(['img'], 'calc.png', { type: 'image/png' });
    component.addFiles([validFile]);
    component.form.setValue({
      titre: 'Calculatrice TI-83',
      categorieId: '1',
      prix: '250',
      description: 'Très bon état général pour les cours de mathématiques.',
    });

    annonceServiceSpy.createAnnonce.and.returnValue(
      of({
        id: 50,
        titre: 'Calculatrice TI-83',
        description: 'Très bon état général pour les cours de mathématiques.',
        prix: 250,
        datePublication: '2026-11-29T10:00:00Z',
        dateVente: null,
        etat: 'DISPONIBLE',
        statutModeration: 'EN_ATTENTE',
        version: 0,
        categorie: { id: 1, libelle: 'Livres' },
        vendeur: {
          id: 7,
          nom: 'Vendeur Test',
          email: 'vendeur@ensiad.ma',
          telephone: '0611223344',
          filiere: 'GL',
          anneeScolaire: '2ème année',
        },
        photos: [{ id: 1, ordre: 1, url: '/photos/calc.png' }],
      })
    );

    component.onSubmit();

    expect(router.navigate).toHaveBeenCalledWith(['/mes-annonces']);
  });
});
