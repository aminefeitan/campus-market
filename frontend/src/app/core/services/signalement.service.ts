import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreerSignalementRequest,
  MotifSignalement,
  SignalementResponse,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class SignalementService {
  private readonly http = inject(HttpClient);

  signalerAnnonce(annonceId: number, motif: MotifSignalement): Observable<SignalementResponse> {
    const payload: CreerSignalementRequest = { motif };
    return this.http.post<SignalementResponse>(`/api/annonces/${annonceId}/signalements`, payload);
  }
}
