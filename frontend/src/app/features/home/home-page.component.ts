import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  CategorieResponse,
  CategorieStatItem,
  PublicStatsResponse,
  extractApiError,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CatalogueService } from '../../core/services/catalogue.service';
import { FavorisService } from '../../core/services/favoris.service';
import { AnnonceCardComponent } from '../../shared/components/annonce-card/annonce-card.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

interface CategoryTile {
  id: number;
  libelle: string;
  nombreAnnonces: number;
}

@Component({
  selector: 'cm-home-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonComponent,
    KpiCardComponent,
    AnnonceCardComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <!-- Hero Section -->
    <section class="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-950 text-white dark:border-slate-800">
      <div class="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent-400/20 blur-3xl"></div>
      <div class="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl"></div>

      <div class="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div class="max-w-3xl">
          <span class="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-primary-50 backdrop-blur-sm">
            <span class="h-2 w-2 rounded-full bg-accent-400"></span>
            Plateforme étudiante ENSIASD · Zéro frais
          </span>

          <h1 class="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Achetez et vendez entre étudiants, directement sur le campus
          </h1>

          <p class="mt-4 max-w-2xl text-base leading-relaxed text-primary-100 sm:text-lg">
            Manuels, calculatrices, ordinateurs, fournitures ou mobilier : trouvez le bon équipement auprès de vos camarades ou vendez ce dont vous n'avez plus besoin.
          </p>

          <!-- Barre de recherche rapide -->
          <form
            [formGroup]="searchForm"
            (ngSubmit)="onSearchSubmit()"
            class="mt-8 flex flex-col gap-2.5 rounded-2xl bg-white p-2 shadow-elevated sm:flex-row sm:items-center dark:bg-slate-900"
          >
            <div class="flex flex-1 items-center gap-2.5 px-3">
              <svg class="h-5 w-5 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="search"
                formControlName="motCle"
                placeholder="Rechercher un livre, une calculatrice TI, un écran..."
                aria-label="Rechercher dans le catalogue"
                class="w-full bg-transparent py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
            </div>
            <cm-button type="submit" variant="primary" size="md">
              Rechercher
            </cm-button>
          </form>

          <div class="mt-6 flex flex-wrap items-center gap-3">
            <a routerLink="/catalogue">
              <cm-button variant="accent" size="md">Explorer les annonces</cm-button>
            </a>
            @if (authService.isEtudiant()) {
              <a routerLink="/publier">
                <cm-button variant="outline" size="md">Vendre un article</cm-button>
              </a>
            } @else if (!authService.isAuthenticated()) {
              <a routerLink="/inscription">
                <cm-button variant="outline" size="md">Vendre un article</cm-button>
              </a>
            }
          </div>
        </div>
      </div>
    </section>

    <!-- Compteurs publics animés -->
    <section class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      @if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          @for (item of [1, 2, 3, 4]; track item) {
            <cm-skeleton type="kpi" />
          }
        </div>
      } @else if (errorMessage()) {
        <div class="flex flex-col items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-5 text-sm text-rose-800 sm:flex-row dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <span>{{ errorMessage() }}</span>
          <cm-button variant="outline" size="sm" (clicked)="loadHomeData()">Réessayer</cm-button>
        </div>
      } @else {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <cm-kpi-card
            label="Annonces disponibles"
            [value]="animatedAnnonces()"
            subtitle="Offres validées prêtes sur le campus"
            tone="primary"
          />
          <cm-kpi-card
            label="Étudiants inscrits"
            [value]="animatedEtudiants()"
            subtitle="Membres actifs de l'ENSIASD"
            tone="accent"
          />
          <cm-kpi-card
            label="Articles vendus"
            [value]="animatedVendus()"
            subtitle="Échanges réussis entre étudiants"
            tone="warning"
          />
          <cm-kpi-card
            label="Catégories"
            [value]="animatedCategories()"
            subtitle="Rayons dédiés à la vie étudiante"
            tone="neutral"
          />
        </div>
      }
    </section>

    <!-- Grille des catégories -->
    <section class="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
      <div class="flex items-end justify-between gap-4">
        <div>
          <h2 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Parcourir par catégorie
          </h2>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Accédez directement aux articles adaptés à vos besoins académiques.
          </p>
        </div>
        <a
          routerLink="/catalogue"
          class="text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
        >
          Tout voir →
        </a>
      </div>

      <div class="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        @for (cat of categoryTiles(); track cat.id) {
          <a
            [routerLink]="['/catalogue']"
            [queryParams]="{ categorieId: cat.id }"
            class="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft transition-all duration-150 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-card dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary-700"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600 transition-colors group-hover:bg-primary-600 group-hover:text-white dark:bg-primary-950/60 dark:text-primary-400">
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <div class="mt-4">
              <p class="text-sm font-bold text-slate-900 group-hover:text-primary-600 dark:text-slate-100 dark:group-hover:text-primary-400">
                {{ cat.libelle }}
              </p>
              <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {{ cat.nombreAnnonces }} annonce{{ cat.nombreAnnonces > 1 ? 's' : '' }}
              </p>
            </div>
          </a>
        }
      </div>
    </section>

    <!-- 8 dernières annonces validées -->
    <section class="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
      <div class="flex items-end justify-between gap-4">
        <div>
          <h2 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            Dernières annonces publiées
          </h2>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Les nouveautés fraîchement validées par la modération.
          </p>
        </div>
        <a routerLink="/catalogue">
          <cm-button variant="outline" size="sm">Voir tout le catalogue</cm-button>
        </a>
      </div>

      @if (loading()) {
        <div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          @for (item of [1, 2, 3, 4, 5, 6, 7, 8]; track item) {
            <cm-skeleton type="card" />
          }
        </div>
      } @else if (dernieresAnnonces().length === 0) {
        <div class="mt-6">
          <cm-empty-state
            title="Aucune annonce disponible pour le moment"
            description="Soyez le premier étudiant à publier un article sur CampusMarket ENSIASD."
            [actionLabel]="authService.isEtudiant() ? 'Publier une annonce' : 'Explorer le catalogue'"
            (action)="onEmptyCta()"
          />
        </div>
      } @else {
        <div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          @for (annonce of dernieresAnnonces(); track annonce.id) {
            <cm-annonce-card [annonce]="annonce" />
          }
        </div>
      }
    </section>

    <!-- Récemment consultées -->
    @if (favorisService.recentViewed().length > 0) {
      <section class="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div class="flex items-end justify-between gap-4">
          <div>
            <h2 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Récemment consultées
            </h2>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Reprenez votre recherche là où vous l'avez laissée.
            </p>
          </div>
        </div>
        <div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          @for (annonce of favorisService.recentViewed().slice(0, 4); track annonce.id) {
            <cm-annonce-card [annonce]="annonce" />
          }
        </div>
      </section>
    }

    <!-- Comment ça marche + Confiance -->
    <section class="border-t border-slate-200/80 bg-white py-14 dark:border-slate-800 dark:bg-slate-900/50">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="grid gap-10 lg:grid-cols-3">
          <div class="lg:col-span-2">
            <h2 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Comment ça marche sur le campus ?
            </h2>
            <div class="mt-6 grid gap-5 sm:grid-cols-3">
              <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900">
                <span class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600 text-sm font-bold text-white">
                  1
                </span>
                <h3 class="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                  Publiez en 2 minutes
                </h3>
                <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Ajoutez 1 à 5 photos, fixez votre prix étudiant et décrivez votre article.
                </p>
              </div>

              <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900">
                <span class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600 text-sm font-bold text-white">
                  2
                </span>
                <h3 class="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                  Contactez en direct
                </h3>
                <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Joignez le vendeur par téléphone, WhatsApp ou e-mail pour convenir d'un rendez-vous.
                </p>
              </div>

              <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900">
                <span class="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-accent-600 text-sm font-bold text-white">
                  3
                </span>
                <h3 class="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                  Échangez à l'ENSIASD
                </h3>
                <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Remise en main propre sur le campus sans commission ni frais de livraison.
                </p>
              </div>
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-3xl border border-accent-200/80 bg-accent-50/60 p-6 dark:border-accent-900/60 dark:bg-accent-950/30">
            <div>
              <span class="inline-flex rounded-full bg-accent-600 px-3 py-1 text-xs font-semibold text-white">
                Confiance & Modération
              </span>
              <h3 class="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                Un catalogue vérifié entre pairs
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Chaque annonce publiée ou modifiée passe en file de validation. Tout contenu suspect peut être signalé en un clic pour action immédiate de l'administration.
              </p>
            </div>
            <div class="mt-6">
              <a routerLink="/catalogue" class="text-sm font-bold text-accent-700 hover:text-accent-800 dark:text-accent-400">
                Découvrir les annonces vérifiées →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HomePageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly catalogueService = inject(CatalogueService);
  readonly authService = inject(AuthService);
  readonly favorisService = inject(FavorisService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly stats = signal<PublicStatsResponse | null>(null);
  readonly categories = signal<CategorieResponse[]>([]);

  readonly animatedAnnonces = signal(0);
  readonly animatedEtudiants = signal(0);
  readonly animatedVendus = signal(0);
  readonly animatedCategories = signal(0);

  private animFrameId: number | null = null;

  readonly searchForm = this.fb.nonNullable.group({
    motCle: [''],
  });

  readonly dernieresAnnonces = computed(() => this.stats()?.dernieresAnnonces ?? []);

  readonly categoryTiles = computed<CategoryTile[]>(() => {
    const statMap = new Map<number, CategorieStatItem>();
    for (const item of this.stats()?.repartitionParCategorie ?? []) {
      statMap.set(item.categorieId, item);
    }
    return this.categories().map((cat) => ({
      id: cat.id,
      libelle: cat.libelle,
      nombreAnnonces: statMap.get(cat.id)?.nombreAnnonces ?? 0,
    }));
  });

  ngOnInit(): void {
    this.loadHomeData();
  }

  ngOnDestroy(): void {
    if (this.animFrameId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.animFrameId);
    }
  }

  loadHomeData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      stats: this.catalogueService.getPublicStats(),
      categories: this.catalogueService.getCategories(),
    }).subscribe({
      next: ({ stats, categories }) => {
        this.stats.set(stats);
        this.categories.set(categories);
        this.loading.set(false);
        this.animateCounters(stats);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          extractApiError(err, "Impossible de charger les données de la page d'accueil.").message
        );
      },
    });
  }

  onSearchSubmit(): void {
    const motCle = this.searchForm.controls.motCle.value.trim();
    void this.router.navigate(['/catalogue'], {
      queryParams: motCle ? { motCle } : {},
    });
  }

  onEmptyCta(): void {
    if (this.authService.isEtudiant()) {
      void this.router.navigate(['/publier']);
    } else {
      void this.router.navigate(['/catalogue']);
    }
  }

  private animateCounters(target: PublicStatsResponse): void {
    if (typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
      this.animatedAnnonces.set(target.annoncesDisponibles);
      this.animatedEtudiants.set(target.etudiantsInscrits);
      this.animatedVendus.set(target.articlesVendus);
      this.animatedCategories.set(target.nombreCategories);
      return;
    }

    const duration = 600;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);

      this.animatedAnnonces.set(Math.round(target.annoncesDisponibles * eased));
      this.animatedEtudiants.set(Math.round(target.etudiantsInscrits * eased));
      this.animatedVendus.set(Math.round(target.articlesVendus * eased));
      this.animatedCategories.set(Math.round(target.nombreCategories * eased));

      if (progress < 1) {
        this.animFrameId = requestAnimationFrame(step);
      } else {
        this.animFrameId = null;
      }
    };

    this.animFrameId = requestAnimationFrame(step);
  }
}
