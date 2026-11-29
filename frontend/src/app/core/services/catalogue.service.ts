import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AnnonceResponse,
  CataloguePageResponse,
  CategorieResponse,
  FiltreAnnonces,
  PublicStatsResponse,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class CatalogueService {
  private readonly http = inject(HttpClient);

  getCategories(): Observable<CategorieResponse[]> {
    return this.http.get<CategorieResponse[]>('/api/categories');
  }

  getPublicStats(): Observable<PublicStatsResponse> {
    return this.http.get<PublicStatsResponse>('/api/stats/public');
  }

  searchAnnonces(filtre: FiltreAnnonces = {}): Observable<CataloguePageResponse> {
    let params = new HttpParams();

    const motCle = filtre.motCle?.trim();
    if (motCle) {
      params = params.set('motCle', motCle);
    }
    if (filtre.categorieId !== null && filtre.categorieId !== undefined && !Number.isNaN(filtre.categorieId)) {
      params = params.set('categorieId', String(filtre.categorieId));
    }
    if (filtre.prixMin !== null && filtre.prixMin !== undefined && !Number.isNaN(filtre.prixMin)) {
      params = params.set('prixMin', String(filtre.prixMin));
    }
    if (filtre.prixMax !== null && filtre.prixMax !== undefined && !Number.isNaN(filtre.prixMax)) {
      params = params.set('prixMax', String(filtre.prixMax));
    }
    params = params.set('page', String(filtre.page && filtre.page > 0 ? filtre.page : 1));

    return this.http.get<CataloguePageResponse>('/api/annonces', { params });
  }

  getAnnonceById(id: number): Observable<AnnonceResponse> {
    return this.http.get<AnnonceResponse>(`/api/annonces/${id}`);
  }
}
