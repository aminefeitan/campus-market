import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminUserResponse,
  AnnonceResponse,
  DecisionModeration,
  DecisionModerationRequest,
  SignalementAdminResponse,
  StatutModeration,
  StatutSignalement,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ModerationService {
  private readonly http = inject(HttpClient);

  listSignalements(statut?: StatutSignalement | null): Observable<SignalementAdminResponse[]> {
    let params = new HttpParams();
    if (statut) {
      params = params.set('statut', statut);
    }
    return this.http.get<SignalementAdminResponse[]>('/api/admin/signalements', { params });
  }

  deciderSignalement(
    id: number,
    decision: DecisionModeration
  ): Observable<SignalementAdminResponse> {
    const payload: DecisionModerationRequest = { decision };
    return this.http.post<SignalementAdminResponse>(
      `/api/admin/signalements/${id}/decision`,
      payload
    );
  }

  listAnnonces(statut?: StatutModeration | null): Observable<AnnonceResponse[]> {
    let params = new HttpParams();
    if (statut) {
      params = params.set('statut', statut);
    }
    return this.http.get<AnnonceResponse[]>('/api/admin/annonces', { params });
  }

  deciderAnnonce(id: number, decision: DecisionModeration): Observable<AnnonceResponse> {
    const payload: DecisionModerationRequest = { decision };
    return this.http.post<AnnonceResponse>(`/api/admin/annonces/${id}/decision`, payload);
  }

  supprimerAnnonce(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/annonces/${id}`);
  }

  listUtilisateurs(): Observable<AdminUserResponse[]> {
    return this.http.get<AdminUserResponse[]>('/api/admin/utilisateurs');
  }

  bannirUtilisateur(id: number): Observable<AdminUserResponse> {
    return this.http.post<AdminUserResponse>(`/api/admin/utilisateurs/${id}/bannir`, {});
  }

  debannirUtilisateur(id: number): Observable<AdminUserResponse> {
    return this.http.post<AdminUserResponse>(`/api/admin/utilisateurs/${id}/debannir`, {});
  }
}
