import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AvisResponse,
  AvisSummaryResponse,
  extractApiError,
} from '../../../core/models/api.models';
import { AuthService } from '../../../core/services/auth.service';
import { AvisService, AvisSortOption } from '../../../core/services/avis.service';
import { ToastService } from '../../../core/services/toast.service';
import { BadgeComponent } from '../badge/badge.component';
import { ButtonComponent } from '../button/button.component';
import { ConfirmModalComponent } from '../confirm-modal/confirm-modal.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';

@Component({
  selector: 'cm-avis-section',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    SkeletonComponent,
    ConfirmModalComponent,
  ],
  template: `
    <section
      aria-labelledby="avis-heading"
      class="mt-10 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8"
    >
      <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
        <div>
          <h2 id="avis-heading" class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Avis & évaluations
          </h2>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Retours des étudiants ENSIASD sur ce produit et sur le vendeur ({{ vendeurNom }}).
          </p>
        </div>

        @if (summary() && summary()!.vendeurTotalAvis > 0) {
          <div class="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <span class="text-amber-500">★</span>
            <span>Note vendeur : {{ summary()!.vendeurMoyenneNote.toFixed(1) }} / 5</span>
            <span class="text-slate-400">({{ summary()!.vendeurTotalAvis }} avis)</span>
          </div>
        }
      </div>

      @if (loading()) {
        <div class="mt-6">
          <cm-skeleton type="lines" [rows]="4" />
        </div>
      } @else if (errorMessage()) {
        <div class="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <span>{{ errorMessage() }}</span>
          <cm-button variant="outline" size="sm" (clicked)="loadAvis()">Réessayer</cm-button>
        </div>
      } @else {
        @if (summary(); as s) {
        <div class="mt-6 grid gap-8 lg:grid-cols-12">
          <!-- Colonne synthèse -->
          <div class="space-y-6 lg:col-span-4">
            <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-800/40">
              <div class="flex items-baseline gap-3">
                <span class="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {{ s.totalAvis > 0 ? s.moyenneNote.toFixed(1) : '0.0' }}
                </span>
                <div>
                  <div class="flex items-center gap-0.5 text-amber-400" aria-label="Note moyenne">
                    @for (star of stars; track star) {
                      <svg
                        class="h-4 w-4"
                        [class.text-slate-300]="star > Math.round(s.moyenneNote)"
                        [class.dark:text-slate-600]="star > Math.round(s.moyenneNote)"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    }
                  </div>
                  <p class="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {{ s.totalAvis }} avis sur cette annonce
                  </p>
                </div>
              </div>

              <!-- Distribution 5 -> 1 -->
              <div class="mt-5 space-y-2">
                @for (star of [5, 4, 3, 2, 1]; track star) {
                  <button
                    type="button"
                    (click)="toggleNoteFilter(star)"
                    [class]="
                      selectedNoteFilter() === star
                        ? 'flex w-full items-center gap-2.5 rounded-lg bg-primary-50 px-1.5 py-1 text-left text-xs transition dark:bg-primary-950/50'
                        : 'flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-xs transition hover:bg-slate-200/60 dark:hover:bg-slate-700/50'
                    "
                  >
                    <span class="w-8 shrink-0 font-semibold text-slate-700 dark:text-slate-300">{{ star }} ★</span>
                    <span class="block h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <span
                        class="block h-full rounded-full bg-amber-400 transition-all duration-300"
                        [style.width.%]="distributionPercent(star)"
                      ></span>
                    </span>
                    <span class="w-7 text-right text-slate-500 dark:text-slate-400">
                      {{ s.distribution[star] ?? 0 }}
                    </span>
                  </button>
                }
              </div>
            </div>

            <!-- Formulaire d'avis -->
            @if (canSubmitReview()) {
              <div class="rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
                <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                  {{ editingAvisId() ? 'Modifier votre avis' : 'Laisser un avis' }}
                </h3>
                <form [formGroup]="form" (ngSubmit)="submitForm()" class="mt-4 space-y-4">
                  <div>
                    <span class="block text-xs font-medium text-slate-600 dark:text-slate-300">Note</span>
                    <div class="mt-1.5 flex items-center gap-1.5">
                      @for (star of stars; track star) {
                        <button
                          type="button"
                          (click)="form.controls.note.setValue(star)"
                          [attr.aria-label]="star + ' étoiles'"
                          class="rounded-lg p-1 transition hover:scale-110"
                        >
                          <svg
                            class="h-6 w-6"
                            [class.text-amber-400]="star <= form.controls.note.value"
                            [class.text-slate-300]="star > form.controls.note.value"
                            [class.dark:text-slate-600]="star > form.controls.note.value"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        </button>
                      }
                    </div>
                  </div>

                  <div>
                    <label for="cm-avis-comment" class="block text-xs font-medium text-slate-600 dark:text-slate-300">
                      Votre commentaire
                    </label>
                    <textarea
                      id="cm-avis-comment"
                      rows="3"
                      formControlName="commentaire"
                      placeholder="Partagez votre expérience avec cet article ou ce vendeur..."
                      class="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    ></textarea>
                    @if (form.controls.commentaire.touched && form.controls.commentaire.invalid) {
                      <p class="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                        Le commentaire doit contenir entre 5 et 1000 caractères.
                      </p>
                    }
                  </div>

                  @if (formError()) {
                    <p class="text-xs font-medium text-rose-600 dark:text-rose-400">{{ formError() }}</p>
                  }

                  <div class="flex flex-wrap gap-2">
                    <cm-button type="submit" variant="primary" size="sm" [loading]="submitting()">
                      {{ editingAvisId() ? 'Enregistrer' : 'Publier mon avis' }}
                    </cm-button>
                    @if (editingAvisId()) {
                      <cm-button type="button" variant="outline" size="sm" (clicked)="cancelEdit()">
                        Annuler
                      </cm-button>
                    }
                  </div>
                </form>
              </div>
            } @else if (!authService.isAuthenticated()) {
              <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
                <a routerLink="/connexion" class="font-semibold text-primary-600 hover:underline dark:text-primary-400">
                  Connectez-vous
                </a>
                pour publier un avis sur cette annonce.
              </div>
            }
          </div>

          <!-- Colonne liste des avis -->
          <div class="lg:col-span-8">
            <div class="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div class="flex flex-wrap items-center gap-2">
                @if (selectedNoteFilter() !== null) {
                  <button
                    type="button"
                    (click)="toggleNoteFilter(null)"
                    class="inline-flex items-center gap-1.5 rounded-xl bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
                  >
                    Filtre : {{ selectedNoteFilter() }} ★
                    <span aria-hidden="true">×</span>
                  </button>
                } @else {
                  <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Tous les avis ({{ s.avis.length }})
                  </span>
                }
              </div>

              <select
                [value]="sortOption()"
                (change)="onSortChange($event)"
                aria-label="Trier les avis"
                class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-primary-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="RECENT">Plus récents</option>
                <option value="NOTE_DESC">Meilleures notes</option>
                <option value="NOTE_ASC">Notes les plus basses</option>
              </select>
            </div>

            @if (s.avis.length === 0) {
              <div
                class="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 p-8 text-center transition-opacity dark:border-slate-800"
                [class.opacity-50]="filtering()"
              >
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                  </svg>
                </div>
                <p class="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {{ selectedNoteFilter() !== null ? 'Aucun avis avec ' + selectedNoteFilter() + ' étoile(s)' : 'Aucun avis pour le moment' }}
                </p>
                <p class="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                  {{ selectedNoteFilter() !== null ? 'Essayez un autre filtre ou réinitialisez pour voir tous les avis.' : 'Soyez le premier étudiant à partager votre retour sur cette annonce.' }}
                </p>
              </div>
            } @else {
              <div class="space-y-4 transition-opacity" [class.opacity-50]="filtering()">
                @for (avis of s.avis; track avis.id) {
                  <article class="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div class="flex items-center gap-3">
                        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-xs font-bold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
                          {{ initials(avis.auteurNom) }}
                        </div>
                        <div>
                          <div class="flex flex-wrap items-center gap-2">
                            <span class="text-sm font-bold text-slate-900 dark:text-white">{{ avis.auteurNom }}</span>
                            @if (avis.auteurFiliere) {
                              <span class="text-xs text-slate-400">· {{ avis.auteurFiliere }}</span>
                            }
                            @if (avis.achatVerifie) {
                              <cm-badge variant="accent" size="sm">Achat vérifié</cm-badge>
                            }
                          </div>
                          <p class="text-xs text-slate-400">{{ formatDate(avis.dateCreation) }}</p>
                        </div>
                      </div>

                      <div class="flex items-center gap-0.5 text-amber-400">
                        @for (star of stars; track star) {
                          <svg
                            class="h-4 w-4"
                            [class.text-slate-200]="star > avis.note"
                            [class.dark:text-slate-700]="star > avis.note"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        }
                      </div>
                    </div>

                    <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {{ avis.commentaire }}
                    </p>

                    @if (isAuthor(avis) || authService.isAdmin()) {
                      <div class="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        @if (isAuthor(avis)) {
                          <button
                            type="button"
                            (click)="startEdit(avis)"
                            class="text-xs font-semibold text-primary-600 hover:underline dark:text-primary-400"
                          >
                            Modifier
                          </button>
                        }
                        <button
                          type="button"
                          (click)="deleteTarget.set(avis)"
                          class="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                        >
                          {{ authService.isAdmin() && !isAuthor(avis) ? 'Supprimer (Modération)' : 'Supprimer' }}
                        </button>
                      </div>
                    }
                  </article>
                }
              </div>
            }
          </div>
        </div>
        }
      }

      <cm-confirm-modal
        [open]="deleteTarget() !== null"
        title="Supprimer cet avis ?"
        message="Cette action est définitive."
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        [danger]="true"
        [loading]="deleting()"
        (confirmed)="confirmDelete()"
        (cancelled)="deleteTarget.set(null)"
      />
    </section>
  `,
})
export class AvisSectionComponent implements OnChanges {
  @Input({ required: true }) annonceId!: number;
  @Input({ required: true }) vendeurId!: number;
  @Input({ required: true }) vendeurNom!: string;

  private readonly fb = inject(FormBuilder);
  private readonly avisService = inject(AvisService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly Math = Math;
  readonly stars = [1, 2, 3, 4, 5];

  readonly loading = signal(true);
  readonly filtering = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly summary = signal<AvisSummaryResponse | null>(null);
  readonly selectedNoteFilter = signal<number | null>(null);
  readonly sortOption = signal<AvisSortOption>('RECENT');

  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingAvisId = signal<number | null>(null);
  readonly deleteTarget = signal<AvisResponse | null>(null);
  readonly deleting = signal(false);

  readonly form = this.fb.nonNullable.group({
    note: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    commentaire: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
  });

  readonly hasOwnReview = computed(() => {
    const currentId = this.authService.currentUser()?.id;
    const list = this.summary()?.avis ?? [];
    return currentId !== undefined && list.some((a) => a.auteurId === currentId);
  });

  readonly canSubmitReview = computed(() => {
    if (!this.authService.isEtudiant()) return false;
    const currentId = this.authService.currentUser()?.id;
    if (currentId === this.vendeurId) return false;
    if (this.editingAvisId() !== null) return true;
    return !this.hasOwnReview();
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['annonceId'] && this.annonceId) {
      this.selectedNoteFilter.set(null);
      this.editingAvisId.set(null);
      this.loadAvis();
    }
  }

  loadAvis(): void {
    if (this.summary() === null) {
      this.loading.set(true);
    } else {
      this.filtering.set(true);
    }
    this.errorMessage.set(null);
    this.avisService
      .getAvisAnnonce(this.annonceId, this.selectedNoteFilter(), this.sortOption())
      .subscribe({
        next: (data) => {
          this.summary.set(data);
          this.loading.set(false);
          this.filtering.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.filtering.set(false);
          this.errorMessage.set(extractApiError(err, 'Impossible de charger les avis.').message);
        },
      });
  }

  toggleNoteFilter(note: number | null): void {
    if (note !== null && this.selectedNoteFilter() === note) {
      this.selectedNoteFilter.set(null);
    } else {
      this.selectedNoteFilter.set(note);
    }
    this.loadAvis();
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as AvisSortOption;
    this.sortOption.set(value);
    this.loadAvis();
  }

  distributionPercent(star: number): number {
    const s = this.summary();
    if (!s || s.totalAvis === 0) return 0;
    const count = s.distribution[star] ?? 0;
    return Math.round((count / s.totalAvis) * 100);
  }

  isAuthor(avis: AvisResponse): boolean {
    return this.authService.currentUser()?.id === avis.auteurId;
  }

  startEdit(avis: AvisResponse): void {
    this.editingAvisId.set(avis.id);
    this.form.patchValue({ note: avis.note, commentaire: avis.commentaire });
    this.formError.set(null);
  }

  cancelEdit(): void {
    this.editingAvisId.set(null);
    this.form.reset({ note: 5, commentaire: '' });
    this.formError.set(null);
  }

  submitForm(): void {
    if (!this.authService.isAuthenticated()) {
      void this.router.navigate(['/connexion']);
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.formError.set(null);
    const payload = this.form.getRawValue();
    const editId = this.editingAvisId();

    const call$ =
      editId !== null
        ? this.avisService.modifierAvis(editId, payload)
        : this.avisService.creerAvis(this.annonceId, payload);

    call$.subscribe({
      next: () => {
        this.submitting.set(false);
        this.editingAvisId.set(null);
        this.form.reset({ note: 5, commentaire: '' });
        this.toastService.success(
          editId !== null ? 'Votre avis a été mis à jour.' : 'Merci pour votre avis !',
          'Avis publié'
        );
        this.loadAvis();
      },
      error: (err) => {
        this.submitting.set(false);
        this.formError.set(extractApiError(err, "Impossible d'enregistrer votre avis.").message);
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;

    this.deleting.set(true);
    const call$ =
      this.authService.isAdmin() && !this.isAuthor(target)
        ? this.avisService.supprimerAvisAdmin(target.id)
        : this.avisService.supprimerAvis(target.id);

    call$.subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.toastService.info('Avis supprimé.');
        this.loadAvis();
      },
      error: (err) => {
        this.deleting.set(false);
        this.toastService.error(extractApiError(err, 'Suppression impossible.').message);
      },
    });
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }

  formatDate(isoDate: string): string {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
}
