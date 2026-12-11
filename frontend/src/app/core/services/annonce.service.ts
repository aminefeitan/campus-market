import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AnnonceResponse, ChangerEtatRequest, EtatAnnonce, EtatProduit } from '../models/api.models';

export interface AnnoncePayload {
  titre: string;
  description: string;
  prix: number;
  categorieId: number;
  etatProduit?: EtatProduit;
}

@Injectable({ providedIn: 'root' })
export class AnnonceService {
  private readonly http = inject(HttpClient);

  createAnnonce(payload: AnnoncePayload, photos: File[]): Observable<AnnonceResponse> {
    const formData = this.buildMultipartData(payload, photos);
    return this.http.post<AnnonceResponse>('/api/annonces', formData);
  }

  updateAnnonce(
    id: number,
    payload: AnnoncePayload,
    photos: File[] = []
  ): Observable<AnnonceResponse> {
    const formData = this.buildMultipartData(payload, photos);
    return this.http.put<AnnonceResponse>(`/api/annonces/${id}`, formData);
  }

  deleteAnnonce(id: number): Observable<void> {
    return this.http.delete<void>(`/api/annonces/${id}`);
  }

  getMesAnnonces(etat?: EtatAnnonce | null): Observable<AnnonceResponse[]> {
    let params = new HttpParams();
    if (etat) {
      params = params.set('etat', etat);
    }
    return this.http.get<AnnonceResponse[]>('/api/mes-annonces', { params });
  }

  changerEtat(id: number, request: ChangerEtatRequest): Observable<AnnonceResponse> {
    return this.http.patch<AnnonceResponse>(`/api/annonces/${id}/etat`, request);
  }

  private buildMultipartData(payload: AnnoncePayload, photos: File[]): FormData {
    const formData = new FormData();
    const jsonBlob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    formData.append('annonce', jsonBlob);
    for (const file of photos) {
      formData.append('photos', file, file.name);
    }
    return formData;
  }
}
