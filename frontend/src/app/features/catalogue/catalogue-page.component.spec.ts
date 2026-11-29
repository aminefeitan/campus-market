import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { CatalogueService } from '../../core/services/catalogue.service';
import { CataloguePageComponent } from './catalogue-page.component';

describe('CataloguePageComponent', () => {
  let fixture: ComponentFixture<CataloguePageComponent>;
  let component: CataloguePageComponent;
  let catalogueServiceSpy: jasmine.SpyObj<CatalogueService>;
  let router: Router;
  let queryParamSubject: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    queryParamSubject = new BehaviorSubject(convertToParamMap({ motCle: 'java', page: '1' }));

    catalogueServiceSpy = jasmine.createSpyObj<CatalogueService>('CatalogueService', [
      'getCategories',
      'searchAnnonces',
    ]);
    catalogueServiceSpy.getCategories.and.returnValue(of([{ id: 1, libelle: 'Livres' }]));
    catalogueServiceSpy.searchAnnonces.and.returnValue(
      of({
        content: [],
        page: 1,
        size: 12,
        totalElements: 0,
        totalPages: 0,
        first: true,
        last: true,
      })
    );

    await TestBed.configureTestingModule({
      imports: [CataloguePageComponent],
      providers: [
        provideRouter([]),
        { provide: CatalogueService, useValue: catalogueServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: queryParamSubject.asObservable(),
            snapshot: { queryParams: { motCle: 'java', page: '1' } },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CataloguePageComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('devrait synchroniser les paramètres URL initiaux dans le formulaire et lancer la recherche', () => {
    expect(component.filterForm.controls.motCle.value).toBe('java');
    expect(catalogueServiceSpy.searchAnnonces).toHaveBeenCalledWith(
      jasmine.objectContaining({ motCle: 'java', page: 1 })
    );
  });

  it('devrait bloquer la soumission si prixMin > prixMax', () => {
    spyOn(router, 'navigate');
    component.filterForm.patchValue({ prixMin: '500', prixMax: '100' });

    component.applyFilters();

    expect(component.filterError()).toBe('Le prix minimum ne peut pas dépasser le prix maximum.');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('devrait réinitialiser les filtres et vider les query params', () => {
    spyOn(router, 'navigate');
    component.resetFilters();

    expect(component.filterForm.controls.motCle.value).toBe('');
    expect(router.navigate).toHaveBeenCalledWith([], jasmine.objectContaining({ queryParams: {} }));
  });
});
