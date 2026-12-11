import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, firstValueFrom, map, of, switchMap, tap } from 'rxjs';
import {
  LoginRequest,
  RegisterRequest,
  UpdateProfilRequest,
  UtilisateurResponse,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly currentUser = signal<UtilisateurResponse | null>(null);
  readonly initialized = signal<boolean>(false);

  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isEtudiant = computed(() => this.currentUser()?.role === 'ROLE_ETUDIANT');
  readonly isAdmin = computed(() => this.currentUser()?.role === 'ROLE_ADMIN');
  readonly userInitials = computed(() => {
    const nom = this.currentUser()?.nom?.trim();
    if (!nom) return 'CM';
    const parts = nom.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });

  async initSession(): Promise<void> {
    if (this.initialized()) {
      return;
    }
    try {
      await firstValueFrom(this.ensureCsrfToken().pipe(catchError(() => of(void 0))));
      const tabToken = sessionStorage.getItem('cm_tab_token');
      if (!tabToken) {
        this.currentUser.set(null);
        return;
      }
      const user = await firstValueFrom(
        this.http.get<UtilisateurResponse>('/api/auth/me').pipe(catchError(() => of(null)))
      );
      if (!user) {
        sessionStorage.removeItem('cm_tab_token');
      }
      this.currentUser.set(user);
    } finally {
      this.initialized.set(true);
    }
  }

  ensureCsrfToken(): Observable<void> {
    return this.http.get<{ token: string }>('/api/auth/csrf').pipe(map(() => void 0));
  }

  register(payload: RegisterRequest): Observable<UtilisateurResponse> {
    return this.ensureCsrfToken().pipe(
      switchMap(() => this.http.post<UtilisateurResponse>('/api/auth/register', payload))
    );
  }

  login(payload: LoginRequest): Observable<UtilisateurResponse> {
    return this.ensureCsrfToken().pipe(
      switchMap(() =>
        this.http.post<UtilisateurResponse>('/api/auth/login', payload, { observe: 'response' })
      ),
      map((res) => {
        const tabToken = res.headers.get('X-CM-Tab-Token');
        if (tabToken) {
          sessionStorage.setItem('cm_tab_token', tabToken);
        }
        return res.body as UtilisateurResponse;
      }),
      tap((user) => this.currentUser.set(user))
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>('/api/auth/logout', {}).pipe(
      tap(() => this.clearSessionLocally()),
      catchError(() => {
        this.clearSessionLocally();
        return of(void 0);
      })
    );
  }

  getProfil(): Observable<UtilisateurResponse> {
    return this.http
      .get<UtilisateurResponse>('/api/profil')
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  updateProfil(payload: UpdateProfilRequest): Observable<UtilisateurResponse> {
    return this.http
      .put<UtilisateurResponse>('/api/profil', payload)
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  clearSessionLocally(): void {
    sessionStorage.removeItem('cm_tab_token');
    this.currentUser.set(null);
  }
}
