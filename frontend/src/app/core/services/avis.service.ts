import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AvisRequest, AvisResponse, AvisSummaryResponse } from '../models/api.models';

export type AvisSortOption = 'RECENT' | 'NOTE_DESC' | 'NOTE_ASC';

@Injectable({ providedIn: 'root' })
export class AvisService {
  private readonly http = inject(HttpClient);

  getAvisAnnonce(
    annonceId: number,
    note?: number | null,
    tri: AvisSortOption = 'RECENT'
  ): Observable<AvisSummaryResponse> {
    let params = new HttpParams().set('tri', tri);
    if (note !== null && note !== undefined) {
      params = params.set('note', String(note));
    }
    return this.http.get<AvisSummaryResponse>(`/api/annonces/${annonceId}/avis`, { params });
  }

  creerAvis(annonceId: number, payload: AvisRequest): Observable<AvisResponse> {
    return this.http.post<AvisResponse>(`/api/annonces/${annonceId}/avis`, payload);
  }

  modifierAvis(avisId: number, payload: AvisRequest): Observable<AvisResponse> {
    return this.http.put<AvisResponse>(`/api/avis/${avisId}`, payload);
  }

  supprimerAvis(avisId: number): Observable<void> {
    return this.http.delete<void>(`/api/avis/${avisId}`);
  }

  supprimerAvisAdmin(avisId: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/avis/${avisId}`);
  }
}
