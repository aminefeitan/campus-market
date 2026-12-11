import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { switchMap } from 'rxjs';
import {
  CataloguePageResponse,
  CategorieResponse,
  FiltreAnnonces,
  extractApiError,
} from '../../core/models/api.models';
import { CatalogueService } from '../../core/services/catalogue.service';
import { AnnonceCardComponent } from '../../shared/components/annonce-card/annonce-card.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { InputComponent } from '../../shared/components/input/input.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SelectComponent, SelectOption } from '../../shared/components/select/select.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

@Component({
  selector: 'cm-catalogue-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AnnonceCardComponent,
    ButtonComponent,
    InputComponent,
    SelectComponent,
    PaginationComponent,
    SkeletonComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <!-- En-tête -->
      <div class="flex flex-col gap-2 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Catalogue des annonces
          </h1>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Articles validés et disponibles sur le campus ENSIASD.
          </p>
        </div>

        @if (!loading() && pageData(); as data) {
          <p class="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {{ data.totalElements }} annonce{{ data.totalElements > 1 ? 's' : '' }} trouvée{{ data.totalElements > 1 ? 's' : '' }}
          </p>
        }
      </div>

      <!-- Barre de filtres -->
      <form
        [formGroup]="filterForm"
        (ngSubmit)="applyFilters()"
        class="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div class="lg:col-span-2">
            <cm-input
              label="Mot-clé"
              type="search"
              placeholder="Titre ou description..."
              formControlName="motCle"
            />
          </div>

          <cm-select
            label="Catégorie"
            placeholder="Toutes les catégories"
            [options]="categoryOptions()"
            formControlName="categorieId"
          />

          <cm-input
            label="Prix min (DH)"
            type="number"
            placeholder="0"
            [min]="0"
            step="1"
            formControlName="prixMin"
          />

          <cm-input
            label="Prix max (DH)"
            type="number"
            placeholder="5000"
            [min]="0"
            step="1"
            formControlName="prixMax"
          />
        </div>

        @if (filterError()) {
          <div
            role="alert"
            class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {{ filterError() }}
          </div>
        }

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div class="text-xs text-slate-500 dark:text-slate-400">
            Tri automatique : les annonces les plus récentes en premier (12 par page).
          </div>

          <div class="flex items-center gap-2.5">
            @if (hasActiveFilters()) {
              <cm-button type="button" variant="ghost" size="sm" (clicked)="resetFilters()">
                Réinitialiser les filtres
              </cm-button>
            }
            <cm-button type="submit" variant="primary" size="sm">
              Appliquer les filtres
            </cm-button>
          </div>
        </div>
      </form>

      <!-- Résultats -->
      <div class="mt-8">
        @if (loading()) {
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @for (item of [1, 2, 3, 4, 5, 6, 7, 8]; track item) {
              <cm-skeleton type="card" />
            }
          </div>
        } @else if (apiError()) {
          <div class="flex flex-col items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-5 text-sm text-rose-800 sm:flex-row dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <span>{{ apiError() }}</span>
            <cm-button variant="outline" size="sm" (clicked)="resetFilters()">
              Réinitialiser les filtres
            </cm-button>
          </div>
        } @else if (!pageData() || pageData()!.content.length === 0) {
          <cm-empty-state
            title="Aucune annonce ne correspond à votre recherche"
            description="Essayez d'élargir votre budget ou de supprimer certains filtres pour découvrir d'autres offres."
            actionLabel="Réinitialiser les filtres"
            (action)="resetFilters()"
          />
        } @else {
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @for (annonce of pageData()!.content; track annonce.id) {
              <cm-annonce-card [annonce]="annonce" />
            }
          </div>

          <div class="mt-10">
            <cm-pagination
              [currentPage]="pageData()!.page"
              [totalPages]="pageData()!.totalPages"
              (pageChange)="onPageChange($event)"
            />
          </div>
        }
      </div>
    </div>
  `,
})
export class CataloguePageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogueService = inject(CatalogueService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly filterError = signal<string | null>(null);
  readonly apiError = signal<string | null>(null);
  readonly categories = signal<CategorieResponse[]>([]);
  readonly pageData = signal<CataloguePageResponse | null>(null);
  readonly currentPage = signal(1);

  readonly categoryOptions = computed<SelectOption[]>(() =>
    this.categories().map((cat) => ({ value: String(cat.id), label: cat.libelle }))
  );

  readonly filterForm = this.fb.nonNullable.group({
    motCle: [''],
    categorieId: [''],
    prixMin: [''],
    prixMax: [''],
  });

  readonly hasActiveFilters = signal(false);

  ngOnInit(): void {
    this.catalogueService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cats) => this.categories.set(cats),
      });

    this.route.queryParamMap
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((params) => {
          const motCle = params.get('motCle') ?? '';
          const categorieIdStr = params.get('categorieId') ?? '';
          const prixMinStr = params.get('prixMin') ?? '';
          const prixMaxStr = params.get('prixMax') ?? '';
          const rawPage = Number(params.get('page') ?? '1');
          const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

          this.filterForm.patchValue(
            {
              motCle,
              categorieId: categorieIdStr,
              prixMin: prixMinStr,
              prixMax: prixMaxStr,
            },
            { emitEvent: false }
          );
          this.currentPage.set(page);
          this.hasActiveFilters.set(Boolean(motCle || categorieIdStr || prixMinStr || prixMaxStr));

          const filtre: FiltreAnnonces = {
            motCle: motCle || null,
            categorieId: categorieIdStr ? Number(categorieIdStr) : null,
            prixMin: prixMinStr !== '' ? Number(prixMinStr) : null,
            prixMax: prixMaxStr !== '' ? Number(prixMaxStr) : null,
            page,
          };

          this.loading.set(true);
          this.apiError.set(null);
          return this.catalogueService.searchAnnonces(filtre);
        })
      )
      .subscribe({
        next: (data) => {
          this.pageData.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.apiError.set(
            extractApiError(err, 'Impossible de charger les résultats du catalogue.').message
          );
        },
      });
  }

  applyFilters(): void {
    this.filterError.set(null);
    const raw = this.filterForm.getRawValue();
    const prixMin = raw.prixMin !== '' ? Number(raw.prixMin) : null;
    const prixMax = raw.prixMax !== '' ? Number(raw.prixMax) : null;

    if (prixMin !== null && (Number.isNaN(prixMin) || prixMin < 0)) {
      this.filterError.set('Le prix minimum doit être positif ou nul.');
      return;
    }
    if (prixMax !== null && (Number.isNaN(prixMax) || prixMax < 0)) {
      this.filterError.set('Le prix maximum doit être positif ou nul.');
      return;
    }
    if (prixMin !== null && prixMax !== null && prixMin > prixMax) {
      this.filterError.set('Le prix minimum ne peut pas dépasser le prix maximum.');
      return;
    }

    const queryParams: Params = {};
    if (raw.motCle.trim()) queryParams['motCle'] = raw.motCle.trim();
    if (raw.categorieId) queryParams['categorieId'] = raw.categorieId;
    if (prixMin !== null) queryParams['prixMin'] = String(prixMin);
    if (prixMax !== null) queryParams['prixMax'] = String(prixMax);

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
    });
  }

  resetFilters(): void {
    this.filterError.set(null);
    this.filterForm.reset({
      motCle: '',
      categorieId: '',
      prixMin: '',
      prixMax: '',
    });
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
    });
  }

  onPageChange(page: number): void {
    const queryParams: Params = { ...this.route.snapshot.queryParams, page: String(page) };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
    });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
