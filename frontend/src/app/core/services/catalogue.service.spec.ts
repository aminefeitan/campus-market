import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CatalogueService } from './catalogue.service';

describe('CatalogueService', () => {
  let service: CatalogueService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CatalogueService],
    });
    service = TestBed.inject(CatalogueService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait construire les paramètres de requête de recherche sans champs vides', () => {
    service
      .searchAnnonces({
        motCle: '  calculatrice  ',
        categorieId: 2,
        prixMin: 50,
        prixMax: 300,
        page: 2,
      })
      .subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === '/api/annonces' &&
        r.params.get('motCle') === 'calculatrice' &&
        r.params.get('categorieId') === '2' &&
        r.params.get('prixMin') === '50' &&
        r.params.get('prixMax') === '300' &&
        r.params.get('page') === '2'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ content: [], page: 2, size: 12, totalElements: 0, totalPages: 0, first: false, last: true });
  });

  it('devrait récupérer les statistiques publiques et les catégories', () => {
    service.getPublicStats().subscribe();
    service.getCategories().subscribe();

    const statsReq = httpMock.expectOne('/api/stats/public');
    expect(statsReq.request.method).toBe('GET');
    statsReq.flush({
      annoncesDisponibles: 10,
      etudiantsInscrits: 25,
      articlesVendus: 4,
      nombreCategories: 7,
      repartitionParCategorie: [],
      dernieresAnnonces: [],
    });

    const catReq = httpMock.expectOne('/api/categories');
    expect(catReq.request.method).toBe('GET');
    catReq.flush([{ id: 1, libelle: 'Livres' }]);
  });
});
