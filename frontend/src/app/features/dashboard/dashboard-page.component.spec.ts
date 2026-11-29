import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { of } from 'rxjs';
import { StatsService } from '../../core/services/stats.service';
import { DashboardPageComponent } from './dashboard-page.component';

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let component: DashboardPageComponent;
  let statsServiceSpy: jasmine.SpyObj<StatsService>;

  beforeEach(async () => {
    statsServiceSpy = jasmine.createSpyObj<StatsService>('StatsService', [
      'getAcheteurStats',
      'getVendeurStats',
    ]);

    statsServiceSpy.getAcheteurStats.and.returnValue(
      of({
        reservationsEnCours: 2,
        signalementsEmis: 1,
        nouveautes7Jours: 8,
        statsParCategorie: [{ categorieId: 1, libelle: 'Livres', nombreAnnonces: 5, prixMoyen: 90 }],
      })
    );

    statsServiceSpy.getVendeurStats.and.returnValue(
      of({
        totalAnnonces: 4,
        annoncesParEtat: [
          { label: 'DISPONIBLE', count: 2 },
          { label: 'VENDUE', count: 2 },
        ],
        annoncesParStatutModeration: [{ label: 'VALIDEE', count: 4 }],
        chiffreAffairesTotal: 650,
        prixMoyen: 162.5,
        tauxVentePourcent: 50,
        ventesParMois: [{ mois: '2026-11', count: 2, montant: 650 }],
      })
    );

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        provideCharts(withDefaultRegisterables()),
        { provide: StatsService, useValue: statsServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('devrait charger les statistiques acheteur et vendeur et préparer les données Chart.js', () => {
    expect(component.loading()).toBeFalse();
    expect(component.vendeurStats()?.totalAnnonces).toBe(4);
    expect(component.vendeurEtatChart().labels).toEqual(['Disponible', 'Vendue']);
    expect(component.acheteurCountChart().datasets[0].data).toEqual([5]);
  });

  it('devrait basculer entre les onglets Vendeur et Acheteur', () => {
    expect(component.activeTab()).toBe('VENDEUR');
    component.activeTab.set('ACHETEUR');
    fixture.detectChanges();
    expect(component.activeTab()).toBe('ACHETEUR');
  });
});
