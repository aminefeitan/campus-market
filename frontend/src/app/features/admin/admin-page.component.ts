import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { forkJoin, Observable } from 'rxjs';
import {
  AdminStatsResponse,
  AdminUserResponse,
  AnnonceResponse,
  DecisionModeration,
  SignalementAdminResponse,
  StatutModeration,
  StatutSignalement,
  extractApiError,
} from '../../core/models/api.models';
import { ModerationService } from '../../core/services/moderation.service';
import { StatsService } from '../../core/services/stats.service';
import { ToastService } from '../../core/services/toast.service';
import { BadgeComponent, BadgeVariant } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  DashboardLayoutComponent,
  SidebarNavItem,
} from '../../shared/layout/dashboard-layout/dashboard-layout.component';

type AdminActionType = DecisionModeration | 'SUPPRIMER' | 'BANNIR_USER' | 'DEBANNIR_USER';

interface PendingDecisionAction {
  targetType: 'SIGNALEMENT' | 'ANNONCE' | 'UTILISATEUR';
  targetId: number;
  annonceId: number;
  decision: AdminActionType;
  title: string;
  message: string;
  danger: boolean;
}

const MODERATION_LABELS: Record<string, string> = {
  EN_ATTENTE: 'En attente',
  VALIDEE: 'Validée',
  REJETEE: 'Rejetée',
};

@Component({
  selector: 'cm-admin-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    BaseChartDirective,
    DashboardLayoutComponent,
    KpiCardComponent,
    ButtonComponent,
    BadgeComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ConfirmModalComponent,
  ],
  template: `
    <cm-dashboard-layout sidebarTitle="Administration" [navItems]="navItems">
      <div class="space-y-8">
        <!-- En-tête -->
        <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span class="inline-flex rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
                Espace Modérateur ENSIASD
              </span>
              <h1 class="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Modération & Statistiques globales
              </h1>
              <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Traitez les signalements et validez les annonces en attente dans une transaction atomique.
              </p>
            </div>
            <cm-button variant="outline" size="sm" (clicked)="loadAll()">Actualiser</cm-button>
          </div>
        </div>

        <!-- KPIs + Graphiques Admin -->
        @if (stats(); as s) {
          @if (statsLoading()) {
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              @for (item of [1, 2, 3, 4]; track item) {
                <cm-skeleton type="kpi" />
              }
            </div>
          } @else if (statsError()) {
            <div class="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              <span>{{ statsError() }}</span>
              <cm-button variant="outline" size="sm" (clicked)="loadAll()">Réessayer</cm-button>
            </div>
          } @else {
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <cm-kpi-card
                label="Signalements ouverts"
                [value]="s.signalementsOuverts"
                [subtitle]="s.signalementsTraites + ' déjà traités'"
                tone="danger"
              />
              <cm-kpi-card
                label="Signalements traités"
                [value]="s.signalementsTraites"
                subtitle="Historique clôturé"
                tone="accent"
              />
              <cm-kpi-card
                label="Utilisateurs inscrits"
                [value]="s.totalUtilisateurs"
                [subtitle]="s.utilisateursBannis + ' compte(s) banni(s)'"
                tone="primary"
              />
              <cm-kpi-card
                label="Délai moyen traitement"
                [value]="s.delaiMoyenTraitementHeures.toFixed(1) + ' h'"
                subtitle="Temps moyen de clôture"
                tone="warning"
              />
            </div>

            <div class="grid gap-6 lg:grid-cols-3">
              <div class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Modération des annonces
                </h2>
                <div class="mt-4 h-60">
                  <canvas
                    baseChart
                    type="doughnut"
                    [data]="moderationChart()"
                    [options]="doughnutOptions"
                  ></canvas>
                </div>
              </div>

              <div class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Inscriptions mensuelles (6 mois)
                </h2>
                <div class="mt-4 h-60">
                  <canvas
                    baseChart
                    type="line"
                    [data]="inscriptionsChart()"
                    [options]="lineOptions"
                  ></canvas>
                </div>
              </div>

              <div class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Top 5 catégories
                </h2>
                <div class="mt-4 h-60">
                  <canvas
                    baseChart
                    type="bar"
                    [data]="topCategoriesChart()"
                    [options]="barOptions"
                  ></canvas>
                </div>
              </div>
            </div>
          }
        } @else if (statsLoading()) {
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            @for (item of [1, 2, 3, 4]; track item) {
              <cm-skeleton type="kpi" />
            }
          </div>
        } @else if (statsError()) {
          <div class="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <span>{{ statsError() }}</span>
            <cm-button variant="outline" size="sm" (clicked)="loadAll()">Réessayer</cm-button>
          </div>
        }

        <!-- File de modération -->
        <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div class="flex gap-2">
              <button
                type="button"
                (click)="activeQueue.set('SIGNALEMENTS')"
                [class]="
                  activeQueue() === 'SIGNALEMENTS'
                    ? 'rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white shadow-soft'
                    : 'rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                "
              >
                Signalements ({{ signalements().length }})
              </button>
              <button
                type="button"
                (click)="activeQueue.set('ANNONCES')"
                [class]="
                  activeQueue() === 'ANNONCES'
                    ? 'rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white shadow-soft'
                    : 'rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                "
              >
                Annonces à modérer ({{ annoncesQueue().length }})
              </button>
              <button
                type="button"
                (click)="activeQueue.set('UTILISATEURS')"
                [class]="
                  activeQueue() === 'UTILISATEURS'
                    ? 'rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white shadow-soft'
                    : 'rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                "
              >
                Utilisateurs ({{ utilisateurs().length }})
              </button>
            </div>

            @if (activeQueue() === 'SIGNALEMENTS') {
              <div class="flex gap-2">
                <button
                  type="button"
                  (click)="changeSignalementFilter('OUVERT')"
                  [class]="
                    signalementFilter() === 'OUVERT'
                      ? 'rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400'
                  "
                >
                  Ouverts
                </button>
                <button
                  type="button"
                  (click)="changeSignalementFilter('TRAITE')"
                  [class]="
                    signalementFilter() === 'TRAITE'
                      ? 'rounded-lg bg-accent-50 px-3 py-1.5 text-xs font-bold text-accent-700 dark:bg-accent-950/60 dark:text-accent-300'
                      : 'rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400'
                  "
                >
                  Traités
                </button>
              </div>
            } @else if (activeQueue() === 'ANNONCES') {
              <div class="flex gap-2">
                @for (st of ['EN_ATTENTE', 'VALIDEE', 'REJETEE']; track st) {
                  <button
                    type="button"
                    (click)="changeAnnonceFilter($any(st))"
                    [class]="
                      annonceFilter() === st
                        ? 'rounded-lg bg-primary-50 px-3 py-1.5 text-xs font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300'
                        : 'rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400'
                    "
                  >
                    {{ moderationLabel($any(st)) }}
                  </button>
                }
              </div>
            }
          </div>

          <div class="mt-5">
            @if (queueLoading()) {
              <cm-skeleton type="lines" [rows]="4" />
            } @else if (activeQueue() === 'SIGNALEMENTS') {
              @if (signalements().length === 0) {
                <cm-empty-state
                  title="Aucun signalement dans cette file"
                  description="Tout est calme pour le moment."
                />
              } @else {
                <div class="space-y-4">
                  @for (sig of signalements(); track sig.id) {
                    <div class="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                      <div class="min-w-0 flex-1 space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2">
                          <cm-badge variant="danger" size="sm">{{ sig.motif }}</cm-badge>
                          <cm-badge [variant]="sig.statut === 'OUVERT' ? 'warning' : 'accent'" size="sm">
                            {{ sig.statut }}
                          </cm-badge>
                          @if (sig.vendeurBanni) {
                            <cm-badge variant="danger" size="sm">Vendeur banni</cm-badge>
                          }
                        </div>

                        <a
                          [routerLink]="['/annonces', sig.annonceId]"
                          class="block text-base font-bold text-slate-900 hover:text-primary-600 dark:text-white"
                        >
                          {{ sig.annonceTitre }} — {{ sig.annoncePrix }} DH
                        </a>

                        <p class="text-xs text-slate-500 dark:text-slate-400">
                          Vendeur : <span class="font-semibold">{{ sig.vendeurNom }}</span> ({{ sig.vendeurEmail }})
                          · Signalé par {{ sig.auteurNom }} le {{ formatDate(sig.dateSignalement) }}
                        </p>
                      </div>

                      @if (sig.statut === 'OUVERT') {
                        <div class="flex shrink-0 flex-wrap items-center gap-2 whitespace-nowrap lg:flex-nowrap">
                          <cm-button
                            variant="accent"
                            size="sm"
                            (clicked)="askSignalementDecision(sig, 'VALIDER')"
                          >
                            Valider
                          </cm-button>
                          <cm-button
                            variant="outline"
                            size="sm"
                            (clicked)="askSignalementDecision(sig, 'REJETER')"
                          >
                            Rejeter
                          </cm-button>
                          <cm-button
                            variant="danger"
                            size="sm"
                            (clicked)="askSignalementDecision(sig, 'SUPPRIMER')"
                          >
                            Supprimer
                          </cm-button>
                          <cm-button
                            variant="danger"
                            size="sm"
                            (clicked)="askSignalementDecision(sig, 'BANNIR')"
                          >
                            Bannir vendeur
                          </cm-button>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            } @else if (activeQueue() === 'ANNONCES') {
              @if (annoncesQueue().length === 0) {
                <cm-empty-state
                  title="Aucune annonce dans cette file"
                  description="Aucune annonce ne correspond au statut sélectionné."
                />
              } @else {
                <div class="space-y-4">
                  @for (annonce of annoncesQueue(); track annonce.id) {
                    <div class="flex flex-col gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                      <div class="min-w-0 flex-1 space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <cm-badge [variant]="moderationBadgeVariant(annonce.statutModeration)" size="sm">
                            {{ moderationLabel(annonce.statutModeration) }}
                          </cm-badge>
                          <span class="text-xs text-slate-400">{{ annonce.categorie.libelle }}</span>
                        </div>
                        <a
                          [routerLink]="['/annonces', annonce.id]"
                          class="block text-base font-bold text-slate-900 hover:text-primary-600 dark:text-white"
                        >
                          {{ annonce.titre }} — {{ annonce.prix }} DH
                        </a>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                          Par {{ annonce.vendeur.nom }} ({{ annonce.vendeur.email }})
                        </p>
                      </div>

                      <div class="flex shrink-0 flex-wrap items-center gap-2 whitespace-nowrap lg:flex-nowrap">
                        @if (annonce.statutModeration !== 'VALIDEE') {
                          <cm-button
                            variant="accent"
                            size="sm"
                            (clicked)="askAnnonceDecision(annonce, 'VALIDER')"
                          >
                            Valider
                          </cm-button>
                        }
                        @if (annonce.statutModeration !== 'REJETEE') {
                          <cm-button
                            variant="outline"
                            size="sm"
                            (clicked)="askAnnonceDecision(annonce, 'REJETER')"
                          >
                            Rejeter
                          </cm-button>
                        }
                        <cm-button
                          variant="danger"
                          size="sm"
                          (clicked)="askAnnonceDecision(annonce, 'SUPPRIMER')"
                        >
                          Supprimer
                        </cm-button>
                        <cm-button
                          variant="danger"
                          size="sm"
                          (clicked)="askAnnonceDecision(annonce, 'BANNIR')"
                        >
                          Bannir vendeur
                        </cm-button>
                      </div>
                    </div>
                  }
                </div>
              }
            } @else {
              @if (utilisateurs().length === 0) {
                <cm-empty-state
                  title="Aucun utilisateur inscrit"
                  description="Les comptes étudiants apparaîtront ici."
                />
              } @else {
                <div class="space-y-3">
                  @for (user of utilisateurs(); track user.id) {
                    <div class="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                      <div class="space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-sm font-bold text-slate-900 dark:text-white">{{ user.nom }}</span>
                          <cm-badge [variant]="user.banni ? 'danger' : 'accent'" size="sm">
                            {{ user.banni ? 'Banni' : 'Actif' }}
                          </cm-badge>
                          <span class="text-xs text-slate-400">{{ user.filiere }} · {{ user.anneeScolaire }}</span>
                        </div>
                        <p class="text-xs text-slate-500 dark:text-slate-400">
                          {{ user.email }} · {{ user.telephone }} · Inscrit le {{ formatDate(user.dateInscription) }}
                        </p>
                      </div>

                      <div class="flex flex-wrap gap-2">
                        @if (user.banni) {
                          <cm-button
                            variant="outline"
                            size="sm"
                            (clicked)="askUserAction(user, 'DEBANNIR_USER')"
                          >
                            Débannir
                          </cm-button>
                        } @else {
                          <cm-button
                            variant="danger"
                            size="sm"
                            (clicked)="askUserAction(user, 'BANNIR_USER')"
                          >
                            Bannir
                          </cm-button>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            }
          </div>
        </div>
      </div>

      <cm-confirm-modal
        [open]="pendingAction() !== null"
        [title]="pendingAction()?.title ?? ''"
        [message]="pendingAction()?.message ?? ''"
        confirmLabel="Confirmer la décision"
        cancelLabel="Annuler"
        [danger]="pendingAction()?.danger ?? false"
        [loading]="decisionSubmitting()"
        (confirmed)="confirmDecision()"
        (cancelled)="pendingAction.set(null)"
      />
    </cm-dashboard-layout>
  `,
})
export class AdminPageComponent implements OnInit {
  private readonly statsService = inject(StatsService);
  private readonly moderationService = inject(ModerationService);
  private readonly toastService = inject(ToastService);

  readonly statsLoading = signal(true);
  readonly statsError = signal<string | null>(null);
  readonly stats = signal<AdminStatsResponse | null>(null);

  readonly activeQueue = signal<'SIGNALEMENTS' | 'ANNONCES' | 'UTILISATEURS'>('SIGNALEMENTS');
  readonly signalementFilter = signal<StatutSignalement>('OUVERT');
  readonly annonceFilter = signal<StatutModeration>('EN_ATTENTE');

  readonly queueLoading = signal(true);
  readonly signalements = signal<SignalementAdminResponse[]>([]);
  readonly annoncesQueue = signal<AnnonceResponse[]>([]);
  readonly utilisateurs = signal<AdminUserResponse[]>([]);

  readonly pendingAction = signal<PendingDecisionAction | null>(null);
  readonly decisionSubmitting = signal(false);

  readonly navItems: SidebarNavItem[] = [
    { label: 'Modération & Stats', route: '/admin', exact: true },
    { label: 'Mon profil', route: '/profil' },
  ];

  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
  };

  readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

  readonly lineOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

  readonly moderationChart = computed<ChartData<'doughnut'>>(() => {
    const items = this.stats()?.annoncesParStatutModeration ?? [];
    return {
      labels: items.map((i) => MODERATION_LABELS[i.label] ?? i.label),
      datasets: [
        {
          data: items.map((i) => i.count),
          backgroundColor: ['#f59e0b', '#10b981', '#f43f5e'],
          borderWidth: 0,
        },
      ],
    };
  });

  readonly inscriptionsChart = computed<ChartData<'line'>>(() => {
    const items = this.stats()?.inscriptionsParMois ?? [];
    return {
      labels: items.map((i) => i.mois),
      datasets: [
        {
          label: 'Inscriptions',
          data: items.map((i) => i.count),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.14)',
          fill: true,
          tension: 0.35,
        },
      ],
    };
  });

  readonly topCategoriesChart = computed<ChartData<'bar'>>(() => {
    const items = this.stats()?.topCategories ?? [];
    return {
      labels: items.map((i) => i.libelle),
      datasets: [
        {
          label: 'Annonces',
          data: items.map((i) => i.nombreAnnonces),
          backgroundColor: '#10b981',
          borderRadius: 8,
        },
      ],
    };
  });

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.statsLoading.set(true);
    this.queueLoading.set(true);
    this.statsError.set(null);

    forkJoin({
      stats: this.statsService.getAdminStats(),
      signalements: this.moderationService.listSignalements(this.signalementFilter()),
      annonces: this.moderationService.listAnnonces(this.annonceFilter()),
      utilisateurs: this.moderationService.listUtilisateurs(),
    }).subscribe({
      next: ({ stats, signalements, annonces, utilisateurs }) => {
        this.stats.set(stats);
        this.signalements.set(signalements);
        this.annoncesQueue.set(annonces);
        this.utilisateurs.set(utilisateurs);
        this.statsLoading.set(false);
        this.queueLoading.set(false);
      },
      error: (err) => {
        this.statsLoading.set(false);
        this.queueLoading.set(false);
        this.statsError.set(
          extractApiError(err, "Impossible de charger les données d'administration.").message
        );
      },
    });
  }

  changeSignalementFilter(statut: StatutSignalement): void {
    this.signalementFilter.set(statut);
    this.queueLoading.set(true);
    this.moderationService.listSignalements(statut).subscribe({
      next: (list) => {
        this.signalements.set(list);
        this.queueLoading.set(false);
      },
      error: (err) => {
        this.queueLoading.set(false);
        this.toastService.error(extractApiError(err).message);
      },
    });
  }

  changeAnnonceFilter(statut: StatutModeration): void {
    this.annonceFilter.set(statut);
    this.queueLoading.set(true);
    this.moderationService.listAnnonces(statut).subscribe({
      next: (list) => {
        this.annoncesQueue.set(list);
        this.queueLoading.set(false);
      },
      error: (err) => {
        this.queueLoading.set(false);
        this.toastService.error(extractApiError(err).message);
      },
    });
  }

  askSignalementDecision(sig: SignalementAdminResponse, decision: AdminActionType): void {
    this.pendingAction.set({
      targetType: 'SIGNALEMENT',
      targetId: sig.id,
      annonceId: sig.annonceId,
      decision,
      title: this.decisionTitle(decision),
      message: this.decisionMessage(decision, sig.annonceTitre, sig.vendeurNom),
      danger: decision !== 'VALIDER',
    });
  }

  askAnnonceDecision(annonce: AnnonceResponse, decision: AdminActionType): void {
    this.pendingAction.set({
      targetType: 'ANNONCE',
      targetId: annonce.id,
      annonceId: annonce.id,
      decision,
      title: this.decisionTitle(decision),
      message: this.decisionMessage(decision, annonce.titre, annonce.vendeur.nom),
      danger: decision !== 'VALIDER',
    });
  }

  askUserAction(user: AdminUserResponse, decision: 'BANNIR_USER' | 'DEBANNIR_USER'): void {
    this.pendingAction.set({
      targetType: 'UTILISATEUR',
      targetId: user.id,
      annonceId: 0,
      decision,
      title: this.decisionTitle(decision),
      message: this.decisionMessage(decision, '', user.nom),
      danger: decision === 'BANNIR_USER',
    });
  }

  confirmDecision(): void {
    const action = this.pendingAction();
    if (!action) return;

    this.decisionSubmitting.set(true);
    let call$: Observable<unknown>;
    if (action.decision === 'SUPPRIMER') {
      call$ = this.moderationService.supprimerAnnonce(action.annonceId);
    } else if (action.decision === 'BANNIR_USER') {
      call$ = this.moderationService.bannirUtilisateur(action.targetId);
    } else if (action.decision === 'DEBANNIR_USER') {
      call$ = this.moderationService.debannirUtilisateur(action.targetId);
    } else if (action.targetType === 'SIGNALEMENT') {
      call$ = this.moderationService.deciderSignalement(action.targetId, action.decision);
    } else {
      call$ = this.moderationService.deciderAnnonce(action.targetId, action.decision);
    }

    call$.subscribe({
      next: () => {
        this.decisionSubmitting.set(false);
        this.pendingAction.set(null);
        this.toastService.success(
          `Décision « ${action.decision} » appliquée avec succès.`,
          'Modération enregistrée'
        );
        this.loadAll();
      },
      error: (err: unknown) => {
        this.decisionSubmitting.set(false);
        this.toastService.error(
          extractApiError(err, 'Impossible d’appliquer cette décision.').message,
          'Erreur de modération'
        );
      },
    });
  }

  moderationLabel(statut: StatutModeration): string {
    return MODERATION_LABELS[statut] ?? statut;
  }

  moderationBadgeVariant(statut: StatutModeration): BadgeVariant {
    switch (statut) {
      case 'EN_ATTENTE':
        return 'warning';
      case 'REJETEE':
        return 'danger';
      default:
        return 'accent';
    }
  }

  formatDate(isoDate: string): string {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private decisionTitle(decision: AdminActionType): string {
    switch (decision) {
      case 'VALIDER':
        return "Valider l'annonce ?";
      case 'REJETER':
        return "Rejeter l'annonce ?";
      case 'SUPPRIMER':
        return "Supprimer l'annonce ?";
      case 'BANNIR':
      case 'BANNIR_USER':
        return 'Bannir le vendeur ?';
      case 'DEBANNIR_USER':
        return "Réactiver le compte ?";
    }
  }

  private decisionMessage(
    decision: AdminActionType,
    titre: string,
    vendeurNom: string
  ): string {
    switch (decision) {
      case 'VALIDER':
        return `L’annonce « ${titre} » sera rendue visible dans le catalogue public et les signalements associés seront clôturés.`;
      case 'REJETER':
        return `L’annonce « ${titre} » sera retirée du catalogue public et les signalements associés seront clôturés.`;
      case 'SUPPRIMER':
        return `L’annonce « ${titre} », ses photos et les signalements associés seront définitivement supprimés.`;
      case 'BANNIR':
      case 'BANNIR_USER':
        return `Le compte de ${vendeurNom} sera suspendu, ses sessions actives invalidées et toutes ses annonces masquées du catalogue.`;
      case 'DEBANNIR_USER':
        return `Le compte de ${vendeurNom} sera réactivé et pourra à nouveau se connecter.`;
    }
  }
}
