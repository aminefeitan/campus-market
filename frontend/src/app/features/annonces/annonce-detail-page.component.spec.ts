import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AnnonceResponse } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CatalogueService } from '../../core/services/catalogue.service';
import { SignalementService } from '../../core/services/signalement.service';
import { AnnonceDetailPageComponent } from './annonce-detail-page.component';

describe('AnnonceDetailPageComponent', () => {
  let fixture: ComponentFixture<AnnonceDetailPageComponent>;
  let component: AnnonceDetailPageComponent;
  let catalogueServiceSpy: jasmine.SpyObj<CatalogueService>;
  let signalementServiceSpy: jasmine.SpyObj<SignalementService>;
  let authService: AuthService;

  const mockAnnonce: AnnonceResponse = {
    id: 10,
    titre: 'Calculatrice TI-83 Premium CE',
    description: 'Très bon état, utilisée 1 an en prépa.',
    prix: 450,
    datePublication: '2026-11-20T10:00:00Z',
    dateVente: null,
    etat: 'DISPONIBLE',
    statutModeration: 'VALIDEE',
    version: 0,
    categorie: { id: 2, libelle: 'Calculatrices' },
    vendeur: {
      id: 5,
      nom: 'Karim Idrissi',
      email: 'karim@ensiad.ma',
      telephone: '06 12 34 56 78',
      filiere: 'Data Science & IA',
      anneeScolaire: '2ème année',
    },
    photos: [
      { id: 101, ordre: 1, url: '/photos/p1.jpg' },
      { id: 102, ordre: 2, url: '/photos/p2.jpg' },
    ],
  };

  beforeEach(async () => {
    catalogueServiceSpy = jasmine.createSpyObj<CatalogueService>('CatalogueService', ['getAnnonceById']);
    signalementServiceSpy = jasmine.createSpyObj<SignalementService>('SignalementService', [
      'signalerAnnonce',
    ]);

    catalogueServiceSpy.getAnnonceById.and.returnValue(of(mockAnnonce));

    await TestBed.configureTestingModule({
      imports: [AnnonceDetailPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CatalogueService, useValue: catalogueServiceSpy },
        { provide: SignalementService, useValue: signalementServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: '10' })),
          },
        },
      ],
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    authService.initialized.set(true);
    authService.currentUser.set({
      id: 2,
      nom: 'Acheteur Test',
      email: 'acheteur@ensiad.ma',
      telephone: '0600000000',
      role: 'ROLE_ETUDIANT',
      dateInscription: '2026-10-01T10:00:00Z',
      filiere: 'GL',
      anneeScolaire: '1ère année',
    });

    fixture = TestBed.createComponent(AnnonceDetailPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('devrait formater les liens directs tel, WhatsApp et mailto en toute sécurité', () => {
    expect(component.telHref()).toBe('tel:0612345678');
    expect(component.whatsAppHref()).toBe('https://wa.me/212612345678');
    expect(component.mailtoHref()).toContain('mailto:karim%40ensiad.ma');
  });

  it('devrait permettre de naviguer dans la galerie photos', () => {
    expect(component.activePhoto()?.id).toBe(101);
    component.nextPhoto();
    expect(component.activePhoto()?.id).toBe(102);
    component.prevPhoto();
    expect(component.activePhoto()?.id).toBe(101);
  });

  it('devrait soumettre un signalement et marquer alreadyReported sur succès', () => {
    signalementServiceSpy.signalerAnnonce.and.returnValue(
      of({
        id: 1,
        motif: 'ARNAQUE',
        statut: 'OUVERT',
        dateSignalement: '2026-11-29T10:00:00Z',
        annonceId: 10,
      })
    );

    component.openReportModal();
    component.reportForm.setValue({ motif: 'ARNAQUE' });
    component.submitReport();

    expect(signalementServiceSpy.signalerAnnonce).toHaveBeenCalledWith(10, 'ARNAQUE');
    expect(component.alreadyReported()).toBeTrue();
    expect(component.reportModalOpen()).toBeFalse();
  });

  it('devrait marquer alreadyReported si le backend retourne 409', () => {
    signalementServiceSpy.signalerAnnonce.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              status: 409,
              code: 'SIGNALEMENT_DEJA_EXISTANT',
              message: 'Vous avez déjà signalé cette annonce.',
              fieldErrors: [],
            },
          })
      )
    );

    component.openReportModal();
    component.submitReport();

    expect(component.alreadyReported()).toBeTrue();
    expect(component.reportModalOpen()).toBeFalse();
  });
});
