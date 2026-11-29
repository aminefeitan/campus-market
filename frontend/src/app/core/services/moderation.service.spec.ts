import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ModerationService } from './moderation.service';

describe('ModerationService', () => {
  let service: ModerationService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), ModerationService],
    });
    service = TestBed.inject(ModerationService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('devrait lister les signalements OUVERT et soumettre une décision atomique', () => {
    service.listSignalements('OUVERT').subscribe();
    const listReq = httpMock.expectOne(
      (r) => r.url === '/api/admin/signalements' && r.params.get('statut') === 'OUVERT'
    );
    expect(listReq.request.method).toBe('GET');
    listReq.flush([]);

    service.deciderSignalement(9, 'BANNIR').subscribe();
    const decReq = httpMock.expectOne('/api/admin/signalements/9/decision');
    expect(decReq.request.method).toBe('POST');
    expect(decReq.request.body).toEqual({ decision: 'BANNIR' });
    decReq.flush({});
  });
});
