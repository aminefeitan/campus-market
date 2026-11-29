import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AnnonceService } from './annonce.service';

describe('AnnonceService', () => {
  let service: AnnonceService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), AnnonceService],
    });
    service = TestBed.inject(AnnonceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait envoyer une requête multipart FormData lors de la création', () => {
    const file = new File(['abc'], 'photo.jpg', { type: 'image/jpeg' });
    service
      .createAnnonce(
        {
          titre: 'Livre Java Spring Boot',
          description: 'Excellent état général avec exercices corrigés.',
          prix: 120,
          categorieId: 1,
        },
        [file]
      )
      .subscribe();

    const req = httpMock.expectOne('/api/annonces');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBeTrue();
    const formData = req.request.body as FormData;
    expect(formData.has('annonce')).toBeTrue();
    expect(formData.getAll('photos').length).toBe(1);
    req.flush({});
  });

  it('devrait filtrer /api/mes-annonces par état et envoyer PATCH /etat avec version', () => {
    service.getMesAnnonces('RESERVEE').subscribe();
    const listReq = httpMock.expectOne((r) => r.url === '/api/mes-annonces' && r.params.get('etat') === 'RESERVEE');
    expect(listReq.request.method).toBe('GET');
    listReq.flush([]);

    service.changerEtat(12, { nouvelEtat: 'VENDUE', version: 3 }).subscribe();
    const patchReq = httpMock.expectOne('/api/annonces/12/etat');
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({ nouvelEtat: 'VENDUE', version: 3 });
    patchReq.flush({});
  });
});
