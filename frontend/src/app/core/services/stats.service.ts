import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AcheteurStatsResponse,
  AdminStatsResponse,
  VendeurStatsResponse,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);

  getAcheteurStats(): Observable<AcheteurStatsResponse> {
    return this.http.get<AcheteurStatsResponse>('/api/stats/acheteur');
  }

  getVendeurStats(): Observable<VendeurStatsResponse> {
    return this.http.get<VendeurStatsResponse>('/api/stats/vendeur');
  }

  getAdminStats(): Observable<AdminStatsResponse> {
    return this.http.get<AdminStatsResponse>('/api/stats/admin');
  }
}
