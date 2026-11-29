import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AnnonceResponse } from '../../core/models/api.models';
import { AnnonceService } from '../../core/services/annonce.service';
import { MesAnnoncesPageComponent } from './mes-annonces-page.component';

describe('MesAnnoncesPageComponent', () => {
  let fixture: ComponentFixture<MesAnnoncesPageComponent>;
  let component: MesAnnoncesPageComponent;
  let annonceServiceSpy: jasmine.SpyObj<AnnonceService>;

  const sampleAnnonce: AnnonceResponse = {
    id: 14,
    titre: 'Clavier mécanique RGB',
    description: 'Très peu utilisé, switchs silencieux, câble USB-C inclus.',
    prix: 320,
    datePublication: '2026-11-25T10:00:00Z',
    dateVente: null,
    etat: 'DISPONIBLE',
    statutModeration: 'EN_ATTENTE',
    version: 1,
    categorie: { id: 4, libelle: 'Électronique' },
    vendeur: {
      id: 7,
      nom: 'Vendeur',
      email: 'vendeur@ensiad.ma',
      telephone: '0600000000',
      filiere: 'GL',
      anneeScolaire: '2ème année',
    },
    photos: [{ id: 1, ordre: 1, url: '/photos/kb.jpg' }],
  };

  beforeEach(async () => {
    annonceServiceSpy = jasmine.createSpyObj<AnnonceService>('AnnonceService', [
      'getMesAnnonces',
      'changerEtat',
      'deleteAnnonce',
    ]);
    annonceServiceSpy.getMesAnnonces.and.returnValue(of([sampleAnnonce]));

    await TestBed.configureTestingModule({
      imports: [MesAnnoncesPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AnnonceService, useValue: annonceServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MesAnnoncesPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('devrait filtrer les annonces par état', () => {
    component.selectFilter('VENDUE');
    expect(annonceServiceSpy.getMesAnnonces).toHaveBeenCalledWith('VENDUE');
  });

  it('devrait recharger la liste en cas de conflit de version 409 lors du changement d’état', () => {
    annonceServiceSpy.changerEtat.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              status: 409,
              code: 'CONFLIT_VERSION',
              message: "L'annonce a été modifiée simultanément.",
              fieldErrors: [],
            },
          })
      )
    );

    const callsBefore = annonceServiceSpy.getMesAnnonces.calls.count();
    component.changeEtat(sampleAnnonce, 'RESERVEE');

    expect(annonceServiceSpy.changerEtat).toHaveBeenCalledWith(14, {
      nouvelEtat: 'RESERVEE',
      version: 1,
    });
    expect(annonceServiceSpy.getMesAnnonces.calls.count()).toBe(callsBefore + 1);
  });

  it('devrait supprimer une annonce après confirmation dans la modale', () => {
    annonceServiceSpy.deleteAnnonce.and.returnValue(of(void 0));

    component.requestDelete(sampleAnnonce);
    expect(component.deleteTarget()?.id).toBe(14);

    component.confirmDelete();

    expect(annonceServiceSpy.deleteAnnonce).toHaveBeenCalledWith(14);
    expect(component.annonces().length).toBe(0);
    expect(component.deleteTarget()).toBeNull();
  });
});
