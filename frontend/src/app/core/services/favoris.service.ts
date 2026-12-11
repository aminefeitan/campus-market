import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AnnonceResponse } from '../models/api.models';
import { AuthService } from './auth.service';

const FAVORIS_KEY = 'cm_favoris_annonces';
const RECENT_KEY = 'cm_recent_annonces';
const MAX_RECENT = 8;

@Injectable({ providedIn: 'root' })
export class FavorisService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly favorisSignal = signal<AnnonceResponse[]>(this.loadList(FAVORIS_KEY));
  private readonly recentSignal = signal<AnnonceResponse[]>(this.loadList(RECENT_KEY));

  readonly favoris = this.favorisSignal.asReadonly();
  readonly recentViewed = this.recentSignal.asReadonly();
  readonly favorisCount = computed(() => this.favorisSignal().length);
  readonly favorisIds = computed(() => new Set(this.favorisSignal().map((a) => a.id)));

  constructor() {
    effect(() => {
      if (this.authService.isEtudiant()) {
        this.syncFromBackend();
      }
    });
  }

  syncFromBackend(): void {
    this.http.get<AnnonceResponse[]>('/api/mes-favoris').subscribe({
      next: (list) => {
        this.favorisSignal.set(list);
        this.saveList(FAVORIS_KEY, list);
      },
      error: () => {
        // Garde le cache local en cas d'indisponibilité réseau
      },
    });

    this.http.get<AnnonceResponse[]>('/api/mes-consultations').subscribe({
      next: (list) => {
        this.recentSignal.set(list);
        this.saveList(RECENT_KEY, list);
      },
      error: () => {
        // Garde le cache local en cas d'indisponibilité réseau
      },
    });
  }

  isFavorite(annonceId: number): boolean {
    return this.favorisIds().has(annonceId);
  }

  toggleFavorite(annonce: AnnonceResponse): boolean {
    const current = this.favorisSignal();
    const exists = current.some((a) => a.id === annonce.id);
    const updated = exists ? current.filter((a) => a.id !== annonce.id) : [annonce, ...current];
    this.favorisSignal.set(updated);
    this.saveList(FAVORIS_KEY, updated);

    if (this.authService.isEtudiant()) {
      const req$ = exists
        ? this.http.delete<void>(`/api/annonces/${annonce.id}/favoris`)
        : this.http.post<void>(`/api/annonces/${annonce.id}/favoris`, {});
      req$.subscribe({
        error: () => {
          // Rollback si erreur serveur
          this.favorisSignal.set(current);
          this.saveList(FAVORIS_KEY, current);
        },
      });
    }

    return !exists;
  }

  recordView(annonce: AnnonceResponse): void {
    const current = this.recentSignal().filter((a) => a.id !== annonce.id);
    const updated = [annonce, ...current].slice(0, MAX_RECENT);
    this.recentSignal.set(updated);
    this.saveList(RECENT_KEY, updated);
  }

  clearFavoris(): void {
    const previous = this.favorisSignal();
    this.favorisSignal.set([]);
    this.saveList(FAVORIS_KEY, []);

    if (this.authService.isEtudiant()) {
      for (const item of previous) {
        this.http.delete<void>(`/api/annonces/${item.id}/favoris`).subscribe();
      }
    }
  }

  private loadList(key: string): AnnonceResponse[] {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveList(key: string, items: AnnonceResponse[]): void {
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }
}
