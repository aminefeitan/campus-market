import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import {
  AnnonceResponse,
  CategorieResponse,
  ETAT_PRODUIT_LABELS,
  EtatProduit,
  applyServerErrorsToForm,
  extractApiError,
} from '../../core/models/api.models';
import { AnnonceService } from '../../core/services/annonce.service';
import { AuthService } from '../../core/services/auth.service';
import { CatalogueService } from '../../core/services/catalogue.service';
import { ToastService } from '../../core/services/toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { InputComponent } from '../../shared/components/input/input.component';
import { SelectComponent, SelectOption } from '../../shared/components/select/select.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  DashboardLayoutComponent,
  SidebarNavItem,
} from '../../shared/layout/dashboard-layout/dashboard-layout.component';

const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface SelectedPhotoPreview {
  file: File;
  previewUrl: string;
  sizeLabel: string;
}

@Component({
  selector: 'cm-annonce-form-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    DashboardLayoutComponent,
    ButtonComponent,
    InputComponent,
    SelectComponent,
    SkeletonComponent,
  ],
  template: `
    <cm-dashboard-layout sidebarTitle="Espace vendeur" [navItems]="navItems">
      <div class="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div>
            <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {{ isEditMode() ? "Modifier l'annonce" : 'Publier une nouvelle annonce' }}
            </h1>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {{
                isEditMode()
                  ? 'Mettez à jour les informations de votre article.'
                  : 'Votre annonce sera vérifiée par la modération avant son apparition dans le catalogue.'
              }}
            </p>
          </div>

          <a routerLink="/mes-annonces">
            <cm-button variant="outline" size="sm">Retour à mes annonces</cm-button>
          </a>
        </div>

        @if (loading()) {
          <div class="mt-6">
            <cm-skeleton type="lines" [rows]="6" />
          </div>
        } @else {
          @if (isEditMode() && existingAnnonce()?.statutModeration === 'VALIDEE') {
            <div class="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              Cette annonce est actuellement publiée. Toute modification la remettra automatiquement en attente de validation.
            </div>
          }

          @if (isSoldBlocked()) {
            <div class="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              Cette annonce est marquée comme vendue et ne peut plus être modifiée.
            </div>
          }

          @if (bannerError()) {
            <div
              role="alert"
              class="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              {{ bannerError() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-6 space-y-6" novalidate>
            <cm-input
              label="Titre de l'annonce"
              placeholder="Ex. Calculatrice graphique TI-83 Premium CE"
              hint="Entre 5 et 100 caractères."
              [required]="true"
              formControlName="titre"
              [error]="fieldError('titre')"
            />

            <div class="grid gap-5 sm:grid-cols-3">
              <cm-select
                label="Catégorie"
                placeholder="Sélectionnez une catégorie"
                [options]="categoryOptions()"
                [required]="true"
                formControlName="categorieId"
                [error]="fieldError('categorieId')"
              />

              <cm-select
                label="État du produit"
                placeholder="Sélectionnez l'état"
                [options]="etatProduitOptions"
                [required]="true"
                formControlName="etatProduit"
              />

              <cm-input
                label="Prix (MAD)"
                type="number"
                placeholder="150"
                [min]="0.01"
                step="0.01"
                [required]="true"
                formControlName="prix"
                [error]="fieldError('prix')"
              />
            </div>

            <div>
              <div class="mb-1.5 flex items-center justify-between">
                <label
                  for="cm-description"
                  class="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Description détaillée <span class="text-rose-500" aria-hidden="true">*</span>
                </label>
                <span class="text-xs text-slate-400">
                  {{ form.controls.description.value.length }} / 2000
                </span>
              </div>
              <textarea
                id="cm-description"
                rows="5"
                formControlName="description"
                placeholder="Décrivez l'état général, l'ancienneté, les accessoires inclus et vos disponibilités sur le campus..."
                [class]="descriptionClasses"
              ></textarea>
              @if (fieldError('description'); as descErr) {
                <p class="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {{ descErr }}
                </p>
              } @else {
                <p class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Minimum 20 caractères. Soyez précis pour faciliter la vente.
                </p>
              }
            </div>

            <!-- Zone Photos -->
            <div>
              <div class="flex items-center justify-between">
                <label class="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Photos de l'article
                  @if (!isEditMode()) {
                    <span class="text-rose-500" aria-hidden="true">*</span>
                  }
                </label>
                <span class="text-xs text-slate-500 dark:text-slate-400">
                  {{ selectedPhotos().length }} / 5 sélectionnée(s)
                </span>
              </div>

              @if (isEditMode() && existingAnnonce()?.photos?.length && selectedPhotos().length === 0) {
                <div class="mt-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <p class="mb-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    Photos actuelles (conservées si vous n'en importez pas de nouvelles) :
                  </p>
                  <div class="flex flex-wrap gap-2.5">
                    @for (photo of existingAnnonce()!.photos; track photo.id) {
                      <img
                        [src]="photo.url"
                        [alt]="existingAnnonce()!.titre"
                        class="h-20 w-24 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                      />
                    }
                  </div>
                </div>
              }

              <div
                class="mt-2.5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition-colors hover:border-primary-400 dark:border-slate-700 dark:bg-slate-800/40"
                (dragover)="onDragOver($event)"
                (drop)="onDrop($event)"
              >
                <svg class="h-9 w-9 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                <p class="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Glissez vos photos ici ou cliquez pour parcourir
                </p>
                <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Formats JPG, PNG ou WebP · 1 à 5 photos · 5 Mo maximum par image
                </p>
                <label class="mt-4 cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-semibold text-primary-600 shadow-soft ring-1 ring-slate-200 transition hover:bg-primary-50 dark:bg-slate-900 dark:text-primary-400 dark:ring-slate-700">
                  Choisir des fichiers
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    class="sr-only"
                    (change)="onFilesSelected($event)"
                  />
                </label>
              </div>

              @if (photoError()) {
                <p class="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {{ photoError() }}
                </p>
              }

              @if (selectedPhotos().length > 0) {
                <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  @for (item of selectedPhotos(); track item.previewUrl; let idx = $index) {
                    <div class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                      <img
                        [src]="item.previewUrl"
                        [alt]="item.file.name"
                        class="aspect-square w-full object-cover"
                      />
                      <button
                        type="button"
                        (click)="removePhoto(idx)"
                        aria-label="Retirer cette photo"
                        class="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white transition hover:bg-rose-600"
                      >
                        <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      <div class="truncate bg-white/90 px-2 py-1 text-[10px] font-medium text-slate-700 dark:bg-slate-900/90 dark:text-slate-300">
                        {{ item.sizeLabel }}
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <div class="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
              <a routerLink="/mes-annonces">
                <cm-button type="button" variant="outline" size="md" [fullWidth]="true">
                  Annuler
                </cm-button>
              </a>
              <cm-button
                type="submit"
                variant="primary"
                size="md"
                [disabled]="isSoldBlocked()"
                [loading]="submitting()"
              >
                {{ isEditMode() ? 'Enregistrer les modifications' : "Publier l'annonce" }}
              </cm-button>
            </div>
          </form>
        }
      </div>
    </cm-dashboard-layout>
  `,
})
export class AnnonceFormPageComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly annonceService = inject(AnnonceService);
  private readonly catalogueService = inject(CatalogueService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly bannerError = signal<string | null>(null);
  readonly photoError = signal<string | null>(null);
  readonly categories = signal<CategorieResponse[]>([]);
  readonly existingAnnonce = signal<AnnonceResponse | null>(null);
  readonly selectedPhotos = signal<SelectedPhotoPreview[]>([]);

  readonly editId = signal<number | null>(null);
  readonly isEditMode = computed(() => this.editId() !== null);
  readonly isSoldBlocked = computed(() => this.existingAnnonce()?.etat === 'VENDUE');

  readonly categoryOptions = computed<SelectOption[]>(() =>
    this.categories().map((cat) => ({ value: String(cat.id), label: cat.libelle }))
  );

  readonly navItems: SidebarNavItem[] = [
    { label: 'Tableau de bord', route: '/dashboard' },
    { label: 'Mes annonces', route: '/mes-annonces' },
    { label: 'Publier une annonce', route: '/publier', exact: true },
    { label: 'Mon profil', route: '/profil' },
  ];

  readonly etatProduitOptions: SelectOption[] = (Object.keys(ETAT_PRODUIT_LABELS) as EtatProduit[]).map(
    (key) => ({ value: key, label: ETAT_PRODUIT_LABELS[key] })
  );

  readonly form = this.fb.nonNullable.group({
    titre: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100)]],
    categorieId: ['', [Validators.required]],
    etatProduit: ['BON_ETAT' as EtatProduit, [Validators.required]],
    prix: ['', [Validators.required, Validators.min(0.01), Validators.max(99999999.99)]],
    description: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(2000)]],
  });

  get descriptionClasses(): string {
    const control = this.form.controls.description;
    const hasErr = (control.touched || control.dirty) && control.invalid;
    const base =
      'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500';
    const border = hasErr
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500'
      : 'border-slate-300 focus:border-primary-500 focus:ring-primary-500/20 dark:border-slate-700 dark:focus:border-primary-400';
    return `${base} ${border}`;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const parsedId = idParam ? Number(idParam) : null;
    if (parsedId && Number.isFinite(parsedId)) {
      this.editId.set(parsedId);
    }

    forkJoin({
      categories: this.catalogueService.getCategories(),
      annonce: parsedId ? this.catalogueService.getAnnonceById(parsedId) : of(null),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, annonce }) => {
          this.categories.set(categories);
          if (annonce) {
            const currentId = this.authService.currentUser()?.id;
            if (currentId !== annonce.vendeur.id) {
              void this.router.navigate(['/acces-refuse']);
              return;
            }
            this.existingAnnonce.set(annonce);
            this.form.patchValue({
              titre: annonce.titre,
              categorieId: String(annonce.categorie.id),
              etatProduit: annonce.etatProduit ?? 'BON_ETAT',
              prix: String(annonce.prix),
              description: annonce.description,
            });
            if (annonce.etat === 'VENDUE') {
              this.form.disable();
            }
          }
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.bannerError.set(
            extractApiError(err, 'Impossible de charger les données du formulaire.').message
          );
        },
      });
  }

  ngOnDestroy(): void {
    for (const item of this.selectedPhotos()) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }

  fieldError(controlName: 'titre' | 'categorieId' | 'prix' | 'description'): string | null {
    const control = this.form.controls[controlName];
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('server')) {
      return control.getError('server') as string;
    }
    if (control.hasError('required')) {
      return 'Ce champ est obligatoire.';
    }
    if (control.hasError('minlength')) {
      return controlName === 'titre'
        ? 'Le titre doit contenir au moins 5 caractères.'
        : 'La description doit contenir au moins 20 caractères.';
    }
    if (control.hasError('maxlength')) {
      return controlName === 'titre'
        ? 'Le titre ne doit pas dépasser 100 caractères.'
        : 'La description ne doit pas dépasser 2000 caractères.';
    }
    if (control.hasError('min') || control.hasError('max')) {
      return 'Le prix doit être strictement positif.';
    }
    return null;
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.addFiles(Array.from(input.files));
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files?.length) {
      this.addFiles(Array.from(event.dataTransfer.files));
    }
  }

  addFiles(files: File[]): void {
    this.photoError.set(null);
    const current = [...this.selectedPhotos()];

    for (const file of files) {
      if (current.length >= MAX_PHOTOS) {
        this.photoError.set('Vous pouvez joindre au maximum 5 photos par annonce.');
        break;
      }
      if (!ALLOWED_TYPES.has(file.type)) {
        this.photoError.set(
          `Le fichier "${file.name}" n'est pas au format JPG, PNG ou WebP.`
        );
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        this.photoError.set(
          `Le fichier "${file.name}" dépasse la limite autorisée de 5 Mo.`
        );
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      current.push({
        file,
        previewUrl,
        sizeLabel: `${(file.size / (1024 * 1024)).toFixed(2)} Mo`,
      });
    }

    this.selectedPhotos.set(current);
  }

  removePhoto(index: number): void {
    const current = [...this.selectedPhotos()];
    const removed = current.splice(index, 1)[0];
    if (removed) {
      URL.revokeObjectURL(removed.previewUrl);
    }
    this.selectedPhotos.set(current);
    this.photoError.set(null);
  }

  onSubmit(): void {
    this.bannerError.set(null);
    this.photoError.set(null);

    if (this.isSoldBlocked()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const photos = this.selectedPhotos().map((p) => p.file);
    if (!this.isEditMode() && photos.length === 0) {
      this.photoError.set('Veuillez ajouter au moins 1 photo (jusqu’à 5 photos).');
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      titre: raw.titre.trim(),
      description: raw.description.trim(),
      prix: Number(raw.prix),
      categorieId: Number(raw.categorieId),
      etatProduit: raw.etatProduit,
    };

    this.submitting.set(true);
    const id = this.editId();
    const request$ = id
      ? this.annonceService.updateAnnonce(id, payload, photos)
      : this.annonceService.createAnnonce(payload, photos);

    request$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.toastService.success(
          id
            ? 'Votre annonce a été mise à jour.'
            : 'Annonce publiée ! Elle est en attente de validation par un administrateur.',
          id ? 'Modifications enregistrées' : 'Annonce créée'
        );
        void this.router.navigate(['/mes-annonces']);
      },
      error: (err) => {
        this.submitting.set(false);
        const apiError = extractApiError(err, "Impossible d'enregistrer l'annonce.");
        const unmapped = applyServerErrorsToForm(this.form, apiError);
        this.bannerError.set(unmapped[0] ?? apiError.message);
      },
    });
  }
}
