import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnnonceResponse, EtatAnnonce, extractApiError } from '../../core/models/api.models';
import { AnnonceService } from '../../core/services/annonce.service';
import { ToastService } from '../../core/services/toast.service';
import { BadgeComponent, BadgeVariant } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  DashboardLayoutComponent,
  SidebarNavItem,
} from '../../shared/layout/dashboard-layout/dashboard-layout.component';

type EtatFilter = 'ALL' | EtatAnnonce;

@Component({
  selector: 'cm-mes-annonces-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DashboardLayoutComponent,
    ButtonComponent,
    BadgeComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ConfirmModalComponent,
  ],
  template: `
    <cm-dashboard-layout sidebarTitle="Espace vendeur" [navItems]="navItems">
      <div class="space-y-6">
        <!-- En-tête -->
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Mes annonces
            </h1>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Suivez la modération et gérez la disponibilité de vos articles.
            </p>
          </div>
          <a routerLink="/publier">
            <cm-button variant="accent" size="md">+ Publier une annonce</cm-button>
          </a>
        </div>

        <!-- Filtres par état -->
        <div class="flex flex-wrap gap-2">
          @for (tab of tabs; track tab.value) {
            <button
              type="button"
              (click)="selectFilter(tab.value)"
              [class]="
                activeFilter() === tab.value
                  ? 'rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white shadow-soft'
                  : 'rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              "
            >
              {{ tab.label }}
            </button>
          }
        </div>

        <!-- Liste -->
        @if (loading()) {
          <div class="space-y-4">
            @for (item of [1, 2, 3]; track item) {
              <div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <cm-skeleton type="lines" [rows]="3" />
              </div>
            }
          </div>
        } @else if (errorMessage()) {
          <div class="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <span>{{ errorMessage() }}</span>
            <cm-button variant="outline" size="sm" (clicked)="loadAnnonces()">Réessayer</cm-button>
          </div>
        } @else if (annonces().length === 0) {
          <cm-empty-state
            title="Aucune annonce dans cette section"
            description="Publiez un nouvel article ou sélectionnez un autre filtre d'état."
            actionLabel="Tout afficher"
            (action)="selectFilter('ALL')"
          />
        } @else {
          <div class="space-y-4">
            @for (annonce of annonces(); track annonce.id) {
              <article
                class="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft transition hover:shadow-card sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
              >
                <div class="flex min-w-0 items-start gap-4">
                  <a
                    [routerLink]="['/annonces', annonce.id]"
                    class="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
                  >
                    @if (primaryPhoto(annonce); as photoUrl) {
                      <img [src]="photoUrl" [alt]="annonce.titre" class="h-full w-full object-cover" />
                    } @else {
                      <div class="flex h-full w-full items-center justify-center text-xs text-slate-400">
                        Sans photo
                      </div>
                    }
                  </a>

                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <cm-badge [variant]="moderationVariant(annonce.statutModeration)" size="sm">
                        {{ moderationLabel(annonce.statutModeration) }}
                      </cm-badge>
                      <cm-badge [variant]="etatVariant(annonce.etat)" size="sm">
                        {{ etatLabel(annonce.etat) }}
                      </cm-badge>
                      <span class="text-xs text-slate-400">{{ annonce.categorie.libelle }}</span>
                    </div>

                    <a
                      [routerLink]="['/annonces', annonce.id]"
                      class="mt-2 block truncate text-base font-bold text-slate-900 hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
                    >
                      {{ annonce.titre }}
                    </a>

                    <div class="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span class="text-sm font-extrabold text-accent-600 dark:text-accent-400">
                        {{ formatPrix(annonce.prix) }}
                      </span>
                      <span>·</span>
                      <span>Publiée le {{ formatDate(annonce.datePublication) }}</span>
                      <span>·</span>
                      <span>{{ annonce.nombreVues ?? 0 }} vue{{ (annonce.nombreVues ?? 0) > 1 ? 's' : '' }}</span>
                    </div>
                  </div>
                </div>

                <!-- Actions -->
                <div class="flex flex-wrap items-center gap-2 sm:justify-end">
                  @if (annonce.etat === 'DISPONIBLE') {
                    <cm-button
                      variant="outline"
                      size="sm"
                      [loading]="updatingId() === annonce.id"
                      (clicked)="changeEtat(annonce, 'RESERVEE')"
                    >
                      Réserver
                    </cm-button>
                    <cm-button
                      variant="accent"
                      size="sm"
                      [loading]="updatingId() === annonce.id"
                      (clicked)="changeEtat(annonce, 'VENDUE')"
                    >
                      Marquer vendue
                    </cm-button>
                  } @else if (annonce.etat === 'RESERVEE') {
                    <cm-button
                      variant="outline"
                      size="sm"
                      [loading]="updatingId() === annonce.id"
                      (clicked)="changeEtat(annonce, 'DISPONIBLE')"
                    >
                      Remettre dispo
                    </cm-button>
                    <cm-button
                      variant="accent"
                      size="sm"
                      [loading]="updatingId() === annonce.id"
                      (clicked)="changeEtat(annonce, 'VENDUE')"
                    >
                      Marquer vendue
                    </cm-button>
                  }

                  @if (annonce.etat !== 'VENDUE') {
                    <a [routerLink]="['/annonces', annonce.id, 'modifier']">
                      <cm-button variant="ghost" size="sm">Modifier</cm-button>
                    </a>
                  }

                  <cm-button
                    variant="danger"
                    size="sm"
                    (clicked)="requestDelete(annonce)"
                  >
                    Supprimer
                  </cm-button>
                </div>
              </article>
            }
          </div>
        }
      </div>

      <cm-confirm-modal
        [open]="deleteTarget() !== null"
        title="Supprimer cette annonce ?"
        [message]="
          'L’annonce « ' +
          (deleteTarget()?.titre ?? '') +
          ' » ainsi que toutes ses photos seront définitivement supprimées.'
        "
        confirmLabel="Supprimer définitivement"
        cancelLabel="Conserver"
        [danger]="true"
        [loading]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="deleteTarget.set(null)"
      />
    </cm-dashboard-layout>
  `,
})
export class MesAnnoncesPageComponent implements OnInit {
  private readonly annonceService = inject(AnnonceService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly activeFilter = signal<EtatFilter>('ALL');
  readonly annonces = signal<AnnonceResponse[]>([]);
  readonly updatingId = signal<number | null>(null);
  readonly deleteTarget = signal<AnnonceResponse | null>(null);
  readonly deleting = signal(false);

  readonly tabs: { value: EtatFilter; label: string }[] = [
    { value: 'ALL', label: 'Toutes' },
    { value: 'DISPONIBLE', label: 'Disponibles' },
    { value: 'RESERVEE', label: 'Réservées' },
    { value: 'VENDUE', label: 'Vendues' },
  ];

  readonly navItems: SidebarNavItem[] = [
    { label: 'Tableau de bord', route: '/dashboard' },
    { label: 'Mes annonces', route: '/mes-annonces', exact: true },
    { label: 'Publier une annonce', route: '/publier' },
    { label: 'Mon profil', route: '/profil' },
  ];

  ngOnInit(): void {
    this.loadAnnonces();
  }

  selectFilter(filter: EtatFilter): void {
    this.activeFilter.set(filter);
    this.loadAnnonces();
  }

  loadAnnonces(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const etat = this.activeFilter() === 'ALL' ? null : (this.activeFilter() as EtatAnnonce);

    this.annonceService.getMesAnnonces(etat).subscribe({
      next: (list) => {
        this.annonces.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          extractApiError(err, 'Impossible de charger vos annonces.').message
        );
      },
    });
  }

  changeEtat(annonce: AnnonceResponse, nouvelEtat: EtatAnnonce): void {
    this.updatingId.set(annonce.id);
    this.annonceService
      .changerEtat(annonce.id, { nouvelEtat, version: annonce.version })
      .subscribe({
        next: (updated) => {
          this.updatingId.set(null);
          const filter = this.activeFilter();
          if (filter !== 'ALL' && updated.etat !== filter) {
            this.annonces.update((items) => items.filter((a) => a.id !== updated.id));
          } else {
            this.annonces.update((items) =>
              items.map((a) => (a.id === updated.id ? updated : a))
            );
          }
          this.toastService.success(
            `Statut mis à jour : ${this.etatLabel(updated.etat)}.`,
            'Disponibilité modifiée'
          );
        },
        error: (err) => {
          this.updatingId.set(null);
          const apiError = extractApiError(err, "Impossible de modifier l'état.");
          this.toastService.error(apiError.message, 'Conflit ou erreur');
          if (apiError.status === 409) {
            this.loadAnnonces();
          }
        },
      });
  }

  requestDelete(annonce: AnnonceResponse): void {
    this.deleteTarget.set(annonce);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.deleting.set(true);
    this.annonceService.deleteAnnonce(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.annonces.update((items) => items.filter((a) => a.id !== target.id));
        this.toastService.success("L'annonce et ses photos ont été supprimées.", 'Supprimée');
      },
      error: (err) => {
        this.deleting.set(false);
        this.toastService.error(
          extractApiError(err, 'Impossible de supprimer cette annonce.').message,
          'Erreur de suppression'
        );
      },
    });
  }

  primaryPhoto(annonce: AnnonceResponse): string | null {
    if (!annonce.photos?.length) return null;
    const sorted = [...annonce.photos].sort((a, b) => a.ordre - b.ordre);
    return sorted[0]?.url ?? null;
  }

  formatPrix(prix: number): string {
    return `${new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(prix)} DH`;
  }

  formatDate(isoDate: string): string {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  etatLabel(etat: EtatAnnonce): string {
    switch (etat) {
      case 'RESERVEE':
        return 'Réservée';
      case 'VENDUE':
        return 'Vendue';
      default:
        return 'Disponible';
    }
  }

  etatVariant(etat: EtatAnnonce): BadgeVariant {
    switch (etat) {
      case 'RESERVEE':
        return 'warning';
      case 'VENDUE':
        return 'neutral';
      default:
        return 'accent';
    }
  }

  moderationLabel(statut: AnnonceResponse['statutModeration']): string {
    switch (statut) {
      case 'EN_ATTENTE':
        return 'En attente de validation';
      case 'REJETEE':
        return 'Rejetée';
      default:
        return 'Validée';
    }
  }

  moderationVariant(statut: AnnonceResponse['statutModeration']): BadgeVariant {
    switch (statut) {
      case 'EN_ATTENTE':
        return 'warning';
      case 'REJETEE':
        return 'danger';
      default:
        return 'primary';
    }
  }
}
