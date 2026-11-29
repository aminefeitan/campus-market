import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { forkJoin } from 'rxjs';
import {
  AcheteurStatsResponse,
  VendeurStatsResponse,
  extractApiError,
} from '../../core/models/api.models';
import { StatsService } from '../../core/services/stats.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  DashboardLayoutComponent,
  SidebarNavItem,
} from '../../shared/layout/dashboard-layout/dashboard-layout.component';

type DashboardTab = 'ACHETEUR' | 'VENDEUR';

const LABEL_TRANSLATIONS: Record<string, string> = {
  DISPONIBLE: 'Disponible',
  RESERVEE: 'Réservée',
  VENDUE: 'Vendue',
  EN_ATTENTE: 'En attente',
  VALIDEE: 'Validée',
  REJETEE: 'Rejetée',
};

@Component({
  selector: 'cm-dashboard-page',
  standalone: true,
  imports: [
    CommonModule,
    BaseChartDirective,
    DashboardLayoutComponent,
    KpiCardComponent,
    ButtonComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <cm-dashboard-layout sidebarTitle="Espace étudiant" [navItems]="navItems">
      <div class="space-y-6">
        <!-- En-tête + Sélecteur d'onglets -->
        <div class="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Tableau de bord
            </h1>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Indicateurs de votre activité d'acheteur et de vendeur sur CampusMarket.
            </p>
          </div>

          <div class="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              (click)="activeTab.set('VENDEUR')"
              [class]="
                activeTab() === 'VENDEUR'
                  ? 'rounded-lg bg-white px-4 py-2 text-xs font-bold text-primary-700 shadow-soft dark:bg-slate-900 dark:text-primary-300'
                  : 'rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300'
              "
            >
              Espace Vendeur
            </button>
            <button
              type="button"
              (click)="activeTab.set('ACHETEUR')"
              [class]="
                activeTab() === 'ACHETEUR'
                  ? 'rounded-lg bg-white px-4 py-2 text-xs font-bold text-primary-700 shadow-soft dark:bg-slate-900 dark:text-primary-300'
                  : 'rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300'
              "
            >
              Espace Acheteur
            </button>
          </div>
        </div>

        @if (loading()) {
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            @for (item of [1, 2, 3, 4]; track item) {
              <cm-skeleton type="kpi" />
            }
          </div>
          <div class="grid gap-6 lg:grid-cols-2">
            <div class="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <cm-skeleton type="lines" [rows]="6" />
            </div>
            <div class="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <cm-skeleton type="lines" [rows]="6" />
            </div>
          </div>
        } @else if (errorMessage()) {
          <div class="flex flex-col items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-5 text-sm text-rose-800 sm:flex-row dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <span>{{ errorMessage() }}</span>
            <cm-button variant="outline" size="sm" (clicked)="loadStats()">Réessayer</cm-button>
          </div>
        } @else if (activeTab() === 'VENDEUR') {
          @if (vendeurStats(); as vStats) {
          <!-- Espace Vendeur -->
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <cm-kpi-card
              label="Total annonces"
              [value]="vStats.totalAnnonces"
              subtitle="Toutes publications confondues"
              tone="primary"
            />
            <cm-kpi-card
              label="Chiffre d'affaires"
              [value]="formatPrix(vStats.chiffreAffairesTotal)"
              subtitle="Montant total des ventes"
              tone="accent"
            />
            <cm-kpi-card
              label="Prix moyen"
              [value]="formatPrix(vStats.prixMoyen)"
              subtitle="Prix moyen de vos articles"
              tone="neutral"
            />
            <cm-kpi-card
              label="Taux de vente"
              [value]="vStats.tauxVentePourcent.toFixed(1) + ' %'"
              subtitle="Part d'annonces vendues"
              tone="warning"
            />
          </div>

          @if (vStats.totalAnnonces === 0) {
            <cm-empty-state
              title="Vous n'avez pas encore publié d'annonce"
              description="Publiez votre premier article pour suivre vos statistiques de vente en temps réel."
              actionLabel="Publier mon premier article"
              (action)="goToPublish()"
            />
          } @else {
            <div class="grid gap-6 lg:grid-cols-2">
              <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Répartition par état de disponibilité
                </h2>
                <div class="mt-4 h-64">
                  <canvas
                    baseChart
                    type="doughnut"
                    [data]="vendeurEtatChart()"
                    [options]="doughnutOptions"
                  ></canvas>
                </div>
              </div>

              <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Annonces par statut de modération
                </h2>
                <div class="mt-4 h-64">
                  <canvas
                    baseChart
                    type="bar"
                    [data]="vendeurModerationChart()"
                    [options]="barOptions"
                  ></canvas>
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                Ventes sur les 6 derniers mois (DH)
              </h2>
              <div class="mt-4 h-72">
                <canvas
                  baseChart
                  type="line"
                  [data]="vendeurMonthlyChart()"
                  [options]="lineOptions"
                ></canvas>
              </div>
            </div>
          }
          }
        } @else if (activeTab() === 'ACHETEUR') {
          @if (acheteurStats(); as aStats) {
          <!-- Espace Acheteur -->
          <div class="grid gap-4 sm:grid-cols-3">
            <cm-kpi-card
              label="Réservations en cours"
              [value]="aStats.reservationsEnCours"
              subtitle="Articles réservés auprès de vendeurs"
              tone="primary"
            />
            <cm-kpi-card
              label="Signalements émis"
              [value]="aStats.signalementsEmis"
              subtitle="Contributions à la sécurité du campus"
              tone="warning"
            />
            <cm-kpi-card
              label="Nouveautés (7 jours)"
              [value]="aStats.nouveautes7Jours"
              subtitle="Nouvelles offres validées cette semaine"
              tone="accent"
            />
          </div>

          @if (aStats.statsParCategorie.length === 0) {
            <cm-empty-state
              title="Aucune statistique catalogue disponible"
              description="Les indicateurs par catégorie apparaîtront dès que des annonces validées seront publiées."
            />
          } @else {
            <div class="grid gap-6 lg:grid-cols-2">
              <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Annonces disponibles par catégorie
                </h2>
                <div class="mt-4 h-72">
                  <canvas
                    baseChart
                    type="bar"
                    [data]="acheteurCountChart()"
                    [options]="barOptions"
                  ></canvas>
                </div>
              </div>

              <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">
                  Prix moyen par catégorie (DH)
                </h2>
                <div class="mt-4 h-72">
                  <canvas
                    baseChart
                    type="bar"
                    [data]="acheteurAvgPriceChart()"
                    [options]="barOptions"
                  ></canvas>
                </div>
              </div>
            </div>
          }
          }
        }
      </div>
    </cm-dashboard-layout>
  `,
})
export class DashboardPageComponent implements OnInit {
  private readonly statsService = inject(StatsService);
  private readonly router = inject(Router);

  readonly activeTab = signal<DashboardTab>('VENDEUR');
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly acheteurStats = signal<AcheteurStatsResponse | null>(null);
  readonly vendeurStats = signal<VendeurStatsResponse | null>(null);

  readonly navItems: SidebarNavItem[] = [
    { label: 'Tableau de bord', route: '/dashboard', exact: true },
    { label: 'Mes annonces', route: '/mes-annonces' },
    { label: 'Publier une annonce', route: '/publier' },
    { label: 'Mon profil', route: '/profil' },
  ];

  readonly doughnutOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
    },
  };

  readonly barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  readonly lineOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  readonly vendeurEtatChart = computed<ChartData<'doughnut'>>(() => {
    const items = this.vendeurStats()?.annoncesParEtat ?? [];
    return {
      labels: items.map((i) => LABEL_TRANSLATIONS[i.label] ?? i.label),
      datasets: [
        {
          data: items.map((i) => i.count),
          backgroundColor: ['#10b981', '#f59e0b', '#6366f1', '#64748b'],
          borderWidth: 0,
        },
      ],
    };
  });

  readonly vendeurModerationChart = computed<ChartData<'bar'>>(() => {
    const items = this.vendeurStats()?.annoncesParStatutModeration ?? [];
    return {
      labels: items.map((i) => LABEL_TRANSLATIONS[i.label] ?? i.label),
      datasets: [
        {
          label: 'Annonces',
          data: items.map((i) => i.count),
          backgroundColor: ['#f59e0b', '#4f46e5', '#f43f5e'],
          borderRadius: 8,
        },
      ],
    };
  });

  readonly vendeurMonthlyChart = computed<ChartData<'line'>>(() => {
    const items = this.vendeurStats()?.ventesParMois ?? [];
    return {
      labels: items.map((i) => i.mois),
      datasets: [
        {
          label: 'Chiffre d’affaires (DH)',
          data: items.map((i) => i.montant),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.14)',
          fill: true,
          tension: 0.35,
        },
      ],
    };
  });

  readonly acheteurCountChart = computed<ChartData<'bar'>>(() => {
    const items = this.acheteurStats()?.statsParCategorie ?? [];
    return {
      labels: items.map((i) => i.libelle),
      datasets: [
        {
          label: 'Annonces disponibles',
          data: items.map((i) => i.nombreAnnonces),
          backgroundColor: '#4f46e5',
          borderRadius: 8,
        },
      ],
    };
  });

  readonly acheteurAvgPriceChart = computed<ChartData<'bar'>>(() => {
    const items = this.acheteurStats()?.statsParCategorie ?? [];
    return {
      labels: items.map((i) => i.libelle),
      datasets: [
        {
          label: 'Prix moyen (DH)',
          data: items.map((i) => i.prixMoyen),
          backgroundColor: '#10b981',
          borderRadius: 8,
        },
      ],
    };
  });

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      acheteur: this.statsService.getAcheteurStats(),
      vendeur: this.statsService.getVendeurStats(),
    }).subscribe({
      next: ({ acheteur, vendeur }) => {
        this.acheteurStats.set(acheteur);
        this.vendeurStats.set(vendeur);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          extractApiError(err, 'Impossible de charger les statistiques du tableau de bord.').message
        );
      },
    });
  }

  formatPrix(value: number): string {
    return `${new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value ?? 0)} DH`;
  }

  goToPublish(): void {
    void this.router.navigate(['/publier']);
  }
}
