import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { of } from 'rxjs';
import { ModerationService } from '../../core/services/moderation.service';
import { StatsService } from '../../core/services/stats.service';
import { AdminPageComponent } from './admin-page.component';

describe('AdminPageComponent', () => {
  let fixture: ComponentFixture<AdminPageComponent>;
  let component: AdminPageComponent;
  let statsServiceSpy: jasmine.SpyObj<StatsService>;
  let moderationServiceSpy: jasmine.SpyObj<ModerationService>;

  beforeEach(async () => {
    statsServiceSpy = jasmine.createSpyObj<StatsService>('StatsService', ['getAdminStats']);
    moderationServiceSpy = jasmine.createSpyObj<ModerationService>('ModerationService', [
      'listSignalements',
      'deciderSignalement',
      'listAnnonces',
      'deciderAnnonce',
    ]);

    statsServiceSpy.getAdminStats.and.returnValue(
      of({
        signalementsOuverts: 1,
        signalementsTraites: 3,
        annoncesParStatutModeration: [{ label: 'EN_ATTENTE', count: 2 }],
        totalUtilisateurs: 15,
        utilisateursBannis: 1,
        inscriptionsParMois: [{ mois: '2026-11', count: 6, montant: 0 }],
        topCategories: [{ categorieId: 1, libelle: 'Livres', nombreAnnonces: 7, prixMoyen: 80 }],
        delaiMoyenTraitementHeures: 4.5,
      })
    );

    const mockSignalement = {
      id: 21,
      motif: 'ARNAQUE' as const,
      statut: 'OUVERT' as const,
      dateSignalement: '2026-11-28T10:00:00Z',
      dateTraitement: null,
      auteurId: 4,
      auteurNom: 'Nadia',
      auteurEmail: 'nadia@ensiad.ma',
      annonceId: 11,
      annonceTitre: 'Laptop suspect',
      annoncePrix: 200,
      annonceEtat: 'DISPONIBLE' as const,
      annonceStatutModeration: 'VALIDEE' as const,
      categorieLibelle: 'Électronique',
      photoPrincipaleUrl: null,
      vendeurId: 8,
      vendeurNom: 'Vendeur Suspect',
      vendeurEmail: 'suspect@ensiad.ma',
      vendeurBanni: false,
    };

    moderationServiceSpy.listSignalements.and.returnValue(of([mockSignalement]));
    moderationServiceSpy.listAnnonces.and.returnValue(of([]));
    moderationServiceSpy.deciderSignalement.and.returnValue(
      of({ ...mockSignalement, statut: 'TRAITE' as const, vendeurBanni: true })
    );

    await TestBed.configureTestingModule({
      imports: [AdminPageComponent],
      providers: [
        provideRouter([]),
        provideCharts(withDefaultRegisterables()),
        { provide: StatsService, useValue: statsServiceSpy },
        { provide: ModerationService, useValue: moderationServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('devrait charger les KPIs admin et les signalements ouverts', () => {
    expect(component.stats()?.signalementsOuverts).toBe(1);
    expect(component.signalements().length).toBe(1);
    expect(component.moderationChart().labels).toEqual(['En attente']);
  });

  it('devrait exécuter la décision BANNIR après confirmation dans la modale', () => {
    const sig = component.signalements()[0];
    component.askSignalementDecision(sig, 'BANNIR');

    expect(component.pendingAction()?.decision).toBe('BANNIR');
    expect(component.pendingAction()?.danger).toBeTrue();

    component.confirmDecision();

    expect(moderationServiceSpy.deciderSignalement).toHaveBeenCalledWith(21, 'BANNIR');
    expect(component.pendingAction()).toBeNull();
  });
});
