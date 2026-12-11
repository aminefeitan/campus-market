import { CommonModule } from '@angular/common';
import { Component, DestroyRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import {
  AnnonceResponse,
  ETAT_PRODUIT_LABELS,
  MotifSignalement,
  PhotoResponse,
  extractApiError,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CatalogueService } from '../../core/services/catalogue.service';
import { FavorisService } from '../../core/services/favoris.service';
import { SignalementService } from '../../core/services/signalement.service';
import { ToastService } from '../../core/services/toast.service';
import { AnnonceCardComponent } from '../../shared/components/annonce-card/annonce-card.component';
import { AvisSectionComponent } from '../../shared/components/avis-section/avis-section.component';
import { BadgeComponent, BadgeVariant } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

interface MotifOption {
  value: MotifSignalement;
  label: string;
  description: string;
}

@Component({
  selector: 'cm-annonce-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    SkeletonComponent,
    AnnonceCardComponent,
    AvisSectionComponent,
  ],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <!-- Fil d'Ariane -->
      <nav aria-label="Fil d'Ariane" class="mb-6 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <a routerLink="/" class="hover:text-primary-600 dark:hover:text-primary-400">Accueil</a>
        <span>/</span>
        <a routerLink="/catalogue" class="hover:text-primary-600 dark:hover:text-primary-400">Catalogue</a>
        @if (annonce(); as item) {
          <span>/</span>
          <a
            routerLink="/catalogue"
            [queryParams]="{ categorieId: item.categorie.id }"
            class="hover:text-primary-600 dark:hover:text-primary-400"
          >
            {{ item.categorie.libelle }}
          </a>
          <span>/</span>
          <span class="truncate text-slate-800 dark:text-slate-200">{{ item.titre }}</span>
        }
      </nav>

      @if (loading()) {
        <div class="grid gap-8 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <div class="aspect-[4/3] w-full animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800"></div>
          </div>
          <div class="space-y-4 lg:col-span-5">
            <cm-skeleton type="lines" [rows]="6" />
          </div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/60 dark:bg-rose-950/40">
          <h1 class="text-lg font-bold text-rose-900 dark:text-rose-200">Annonce inaccessible</h1>
          <p class="mt-2 text-sm text-rose-700 dark:text-rose-300">{{ errorMessage() }}</p>
          <div class="mt-6 flex justify-center gap-3">
            <a routerLink="/catalogue">
              <cm-button variant="primary" size="md">Retour au catalogue</cm-button>
            </a>
          </div>
        </div>
      } @else {
        @if (annonce(); as item) {
        <div class="grid gap-8 lg:grid-cols-12">
          <!-- Galerie photos -->
          <div class="lg:col-span-7">
            <div class="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <div class="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                @if (activePhoto() && !brokenPhotoIds().has(activePhoto()!.id)) {
                  <img
                    [src]="activePhoto()!.url"
                    [alt]="item.titre"
                    (error)="markPhotoBroken(activePhoto()!.id)"
                    class="h-full w-full object-contain"
                  />
                } @else {
                  <div class="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
                    <svg class="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 20.25h16.5a1.5 1.5 0 001.5-1.5V6.75a1.5 1.5 0 00-1.5-1.5H3.75a1.5 1.5 0 00-1.5 1.5v12a1.5 1.5 0 001.5 1.5z" />
                    </svg>
                    <span class="text-sm font-medium">Photo indisponible</span>
                  </div>
                }

                @if (sortedPhotos().length > 1) {
                  <button
                    type="button"
                    (click)="prevPhoto()"
                    aria-label="Photo précédente"
                    class="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-card transition hover:bg-white dark:bg-slate-900/90 dark:text-slate-100"
                  >
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    (click)="nextPhoto()"
                    aria-label="Photo suivante"
                    class="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-card transition hover:bg-white dark:bg-slate-900/90 dark:text-slate-100"
                  >
                    <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                }
              </div>

              @if (sortedPhotos().length > 1) {
                <div class="flex gap-2.5 overflow-x-auto border-t border-slate-100 p-3 dark:border-slate-800">
                  @for (photo of sortedPhotos(); track photo.id; let idx = $index) {
                    <button
                      type="button"
                      (click)="selectedPhotoIndex.set(idx)"
                      [attr.aria-label]="'Afficher la photo ' + (idx + 1)"
                      [class]="
                        idx === selectedPhotoIndex()
                          ? 'relative h-16 w-20 shrink-0 overflow-hidden rounded-xl ring-2 ring-primary-600 ring-offset-2 dark:ring-offset-slate-900'
                          : 'relative h-16 w-20 shrink-0 overflow-hidden rounded-xl opacity-70 transition hover:opacity-100'
                      "
                    >
                      <img [src]="photo.url" [alt]="item.titre + ' miniature ' + (idx + 1)" class="h-full w-full object-cover" />
                    </button>
                  }
                </div>
              }
            </div>

            <!-- Description -->
            <div class="mt-6 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <h2 class="text-base font-bold text-slate-900 dark:text-white">Description détaillée</h2>
              <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {{ item.description }}
              </p>
            </div>
          </div>

          <!-- Informations & Contact vendeur -->
          <div class="space-y-5 lg:col-span-5">
            <div class="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <div class="flex flex-wrap items-center gap-2">
                <cm-badge variant="primary">{{ item.categorie.libelle }}</cm-badge>
                <cm-badge [variant]="etatVariant(item.etat)">{{ etatLabel(item.etat) }}</cm-badge>
                @if (item.etatProduit) {
                  <cm-badge variant="neutral">{{ etatProduitLabel(item.etatProduit) }}</cm-badge>
                }
                @if (item.statutModeration !== 'VALIDEE') {
                  <cm-badge [variant]="item.statutModeration === 'EN_ATTENTE' ? 'warning' : 'danger'">
                    {{ item.statutModeration === 'EN_ATTENTE' ? 'En attente de validation' : 'Rejetée' }}
                  </cm-badge>
                }
              </div>

              <div class="flex items-start justify-between gap-3">
                <h1 class="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {{ item.titre }}
                </h1>
                <button
                  type="button"
                  (click)="favorisService.toggleFavorite(item)"
                  [attr.aria-label]="favorisService.isFavorite(item.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'"
                  class="mt-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-300 hover:text-rose-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  [class.text-rose-500]="favorisService.isFavorite(item.id)"
                  [class.border-rose-200]="favorisService.isFavorite(item.id)"
                >
                  <svg class="h-5 w-5" [attr.fill]="favorisService.isFavorite(item.id) ? 'currentColor' : 'none'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                  </svg>
                </button>
              </div>

              <p class="mt-3 text-3xl font-extrabold tracking-tight text-accent-600 dark:text-accent-400">
                {{ formatPrix(item.prix) }} MAD
              </p>

              <p class="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Publiée le {{ formatDate(item.datePublication) }} · {{ item.nombreVues ?? 0 }} vue{{ (item.nombreVues ?? 0) > 1 ? 's' : '' }}
              </p>
            </div>

            <!-- Carte Vendeur -->
            <div class="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Vendeur étudiant
              </h2>

              <div class="mt-4 flex items-center gap-3.5">
                <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-600 text-sm font-bold text-white">
                  {{ sellerInitials(item.vendeur.nom) }}
                </div>
                <div class="min-w-0">
                  <p class="truncate text-base font-bold text-slate-900 dark:text-white">
                    {{ item.vendeur.nom }}
                  </p>
                  <p class="truncate text-xs text-slate-500 dark:text-slate-400">
                    {{ item.vendeur.filiere || 'Étudiant ENSIASD' }}
                    @if (item.vendeur.anneeScolaire) {
                      · {{ item.vendeur.anneeScolaire }}
                    }
                  </p>
                </div>
              </div>

              @if (isOwner()) {
                <div class="mt-5 rounded-2xl bg-primary-50/80 p-4 text-xs text-primary-900 dark:bg-primary-950/40 dark:text-primary-200">
                  Ceci est votre annonce. Vous pouvez modifier son contenu ou faire évoluer son état depuis votre espace vendeur.
                </div>
                <div class="mt-4 grid gap-2.5 sm:grid-cols-2">
                  <a [routerLink]="['/annonces', item.id, 'modifier']">
                    <cm-button variant="primary" size="md" [fullWidth]="true">Modifier</cm-button>
                  </a>
                  <a routerLink="/mes-annonces">
                    <cm-button variant="outline" size="md" [fullWidth]="true">Mes annonces</cm-button>
                  </a>
                </div>
              } @else {
                <div class="mt-5 space-y-2.5">
                  @if (whatsAppHref(); as waUrl) {
                    <a
                      [href]="waUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-600 px-4 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-accent-700"
                    >
                      <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.094.203-.156.328-.297.5-.156.172-.313.391-.453.516-.156.156-.313.313-.141.625.172.297.781 1.297 1.672 2.094 1.156 1.031 2.125 1.344 2.438 1.5.297.141.484.125.656-.078.188-.203.766-.891.969-1.203.203-.297.406-.25.688-.156.281.109 1.797.844 2.109 1 .297.156.5.234.578.359.078.141.078.797-.172 1.5z" />
                      </svg>
                      Contacter sur WhatsApp
                    </a>
                  }

                  @if (telHref(); as telUrl) {
                    <a
                      [href]="telUrl"
                      class="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                      </svg>
                      Appeler ({{ item.vendeur.telephone }})
                    </a>
                  }

                  @if (mailtoHref(); as mailUrl) {
                    <a
                      [href]="mailUrl"
                      class="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                      </svg>
                      Envoyer un e-mail
                    </a>
                  }
                </div>

                <!-- Bouton Signaler -->
                @if (!authService.isAdmin()) {
                  <div class="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                    @if (alreadyReported()) {
                      <p class="text-center text-xs font-medium text-amber-700 dark:text-amber-400">
                        Vous avez déjà signalé cette annonce. Merci pour votre vigilance.
                      </p>
                    } @else {
                      <button
                        type="button"
                        (click)="openReportModal()"
                        class="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
                        </svg>
                        Signaler cette annonce
                      </button>
                    }
                  </div>
                }
              }
            </div>
          </div>
        </div>

        <!-- Section Avis & Évaluations -->
        <cm-avis-section
          [annonceId]="item.id"
          [vendeurId]="item.vendeur.id"
          [vendeurNom]="item.vendeur.nom"
        />

        <!-- Annonces similaires -->
        @if (relatedAnnonces().length > 0) {
          <section class="mt-12">
            <h2 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Annonces similaires dans {{ item.categorie.libelle }}
            </h2>
            <div class="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              @for (rel of relatedAnnonces(); track rel.id) {
                <cm-annonce-card [annonce]="rel" />
              }
            </div>
          </section>
        }
        }
      }

      <!-- Modal de signalement -->
      @if (reportModalOpen()) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cm-report-title"
        >
          <div
            class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
            (click)="closeReportModal()"
          ></div>

          <div class="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated animate-slide-up dark:border-slate-800 dark:bg-slate-900">
            <h3 id="cm-report-title" class="text-lg font-bold text-slate-900 dark:text-white">
              Signaler cette annonce
            </h3>
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Sélectionnez le motif qui justifie l'examen par l'administrateur.
            </p>

            <form [formGroup]="reportForm" (ngSubmit)="submitReport()" class="mt-5 space-y-2.5">
              @for (option of motifOptions; track option.value) {
                <label
                  class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-primary-300 dark:border-slate-700 dark:hover:border-primary-700"
                >
                  <input
                    type="radio"
                    formControlName="motif"
                    [value]="option.value"
                    class="mt-1 h-4 w-4 text-primary-600 focus:ring-primary-500"
                  />
                  <div class="text-sm">
                    <p class="font-semibold text-slate-900 dark:text-slate-100">{{ option.label }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">{{ option.description }}</p>
                  </div>
                </label>
              }

              @if (reportError()) {
                <p class="text-xs font-medium text-rose-600 dark:text-rose-400">{{ reportError() }}</p>
              }

              <div class="mt-6 flex justify-end gap-2.5 pt-2">
                <cm-button type="button" variant="outline" size="md" [disabled]="reportSubmitting()" (clicked)="closeReportModal()">
                  Annuler
                </cm-button>
                <cm-button type="submit" variant="danger" size="md" [loading]="reportSubmitting()">
                  Envoyer le signalement
                </cm-button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class AnnonceDetailPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogueService = inject(CatalogueService);
  private readonly signalementService = inject(SignalementService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(AuthService);
  readonly favorisService = inject(FavorisService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly annonce = signal<AnnonceResponse | null>(null);
  readonly relatedAnnonces = signal<AnnonceResponse[]>([]);
  readonly selectedPhotoIndex = signal(0);
  readonly brokenPhotoIds = signal<Set<number>>(new Set());

  readonly reportModalOpen = signal(false);
  readonly reportSubmitting = signal(false);
  readonly reportError = signal<string | null>(null);
  readonly alreadyReported = signal(false);

  readonly motifOptions: MotifOption[] = [
    {
      value: 'CONTENU_INTERDIT',
      label: 'Contenu interdit',
      description: 'Produit ou propos contraire au règlement du campus.',
    },
    {
      value: 'ARNAQUE',
      label: 'Suspicion d’arnaque',
      description: 'Prix irréaliste, comportement suspect ou fausse description.',
    },
    {
      value: 'DOUBLON',
      label: 'Doublon',
      description: 'Même article publié plusieurs fois inutilement.',
    },
    {
      value: 'AUTRE',
      label: 'Autre motif',
      description: 'Annonce obsolète, mauvaise catégorie ou autre problème.',
    },
  ];

  readonly reportForm = this.fb.nonNullable.group({
    motif: ['CONTENU_INTERDIT' as MotifSignalement, [Validators.required]],
  });

  readonly sortedPhotos = computed<PhotoResponse[]>(() => {
    const photos = this.annonce()?.photos ?? [];
    return [...photos].sort((a, b) => a.ordre - b.ordre);
  });

  readonly activePhoto = computed<PhotoResponse | null>(() => {
    const photos = this.sortedPhotos();
    if (!photos.length) return null;
    const idx = Math.min(Math.max(0, this.selectedPhotoIndex()), photos.length - 1);
    return photos[idx] ?? null;
  });

  readonly isOwner = computed(() => {
    const currentId = this.authService.currentUser()?.id;
    const sellerId = this.annonce()?.vendeur.id;
    return currentId !== undefined && sellerId !== undefined && currentId === sellerId;
  });

  readonly telHref = computed(() => {
    const digits = this.normalizeMoroccanPhone(this.annonce()?.vendeur.telephone ?? '');
    return digits ? `tel:+${digits}` : null;
  });

  readonly whatsAppHref = computed(() => {
    const item = this.annonce();
    const digits = this.normalizeMoroccanPhone(item?.vendeur.telephone ?? '');
    if (!digits) return null;
    const msg = encodeURIComponent(
      `Bonjour, je suis intéressé par votre annonce "${item?.titre ?? ''}" sur CampusMarket ENSIASD. Est-elle toujours disponible ?`
    );
    return `https://wa.me/${digits}?text=${msg}`;
  });

  readonly mailtoHref = computed(() => {
    const item = this.annonce();
    const email = item?.vendeur.email?.trim() ?? '';
    if (!email || !email.includes('@')) return null;
    const subject = encodeURIComponent(`Intérêt pour votre annonce : ${item?.titre ?? ''}`);
    const body = encodeURIComponent(
      `Bonjour ${item?.vendeur.nom ?? ''},\n\nJe suis intéressé(e) par votre annonce "${item?.titre ?? ''}" sur CampusMarket ENSIASD. Est-elle toujours disponible ?\n\nMerci.`
    );
    return `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
  });

  private normalizeMoroccanPhone(raw: string): string | null {
    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('00')) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0') && digits.length === 10) {
      digits = `212${digits.slice(1)}`;
    }
    return digits.length >= 9 ? digits : null;
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((params) => {
          const id = Number(params.get('id'));
          this.loading.set(true);
          this.errorMessage.set(null);
          this.selectedPhotoIndex.set(0);
          this.brokenPhotoIds.set(new Set());
          this.alreadyReported.set(false);
          return this.catalogueService.getAnnonceById(id);
        })
      )
      .subscribe({
        next: (data) => {
          this.annonce.set(data);
          this.loading.set(false);
          this.favorisService.recordView(data);
          this.catalogueService
            .searchAnnonces({ categorieId: data.categorie.id, page: 1 })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: (res) =>
                this.relatedAnnonces.set(
                  res.content.filter((a) => a.id !== data.id).slice(0, 4)
                ),
            });
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(
            extractApiError(err, "Cette annonce n'est pas disponible ou n'existe plus.").message
          );
        },
      });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.reportModalOpen() && !this.reportSubmitting()) {
      this.closeReportModal();
    }
  }

  prevPhoto(): void {
    const count = this.sortedPhotos().length;
    if (count > 1) {
      this.selectedPhotoIndex.update((i) => (i - 1 + count) % count);
    }
  }

  nextPhoto(): void {
    const count = this.sortedPhotos().length;
    if (count > 1) {
      this.selectedPhotoIndex.update((i) => (i + 1) % count);
    }
  }

  markPhotoBroken(photoId: number): void {
    this.brokenPhotoIds.update((set) => {
      const next = new Set(set);
      next.add(photoId);
      return next;
    });
  }

  openReportModal(): void {
    const item = this.annonce();
    if (!item) return;

    if (!this.authService.isAuthenticated()) {
      this.toastService.info('Connectez-vous pour signaler une annonce.', 'Connexion requise');
      void this.router.navigate(['/connexion'], {
        queryParams: { returnUrl: `/annonces/${item.id}` },
      });
      return;
    }

    this.reportError.set(null);
    this.reportModalOpen.set(true);
  }

  closeReportModal(): void {
    if (!this.reportSubmitting()) {
      this.reportModalOpen.set(false);
    }
  }

  submitReport(): void {
    const item = this.annonce();
    if (!item || this.reportForm.invalid) return;

    this.reportError.set(null);
    this.reportSubmitting.set(true);

    const motif = this.reportForm.controls.motif.value;
    this.signalementService.signalerAnnonce(item.id, motif).subscribe({
      next: () => {
        this.reportSubmitting.set(false);
        this.reportModalOpen.set(false);
        this.alreadyReported.set(true);
        this.toastService.success(
          "Votre signalement a bien été transmis à l'administrateur.",
          'Signalement envoyé'
        );
      },
      error: (err) => {
        this.reportSubmitting.set(false);
        const apiError = extractApiError(err, "Impossible d'envoyer le signalement.");
        if (apiError.status === 409) {
          this.alreadyReported.set(true);
          this.reportModalOpen.set(false);
          this.toastService.warning(apiError.message, 'Signalement déjà existant');
          return;
        }
        this.reportError.set(apiError.message);
      },
    });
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
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  sellerInitials(nom: string): string {
    const parts = nom.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'ET';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  etatLabel(etat: AnnonceResponse['etat']): string {
    switch (etat) {
      case 'RESERVEE':
        return 'Réservée';
      case 'VENDUE':
        return 'Vendue';
      default:
        return 'Disponible';
    }
  }

  etatProduitLabel(etat: AnnonceResponse['etatProduit']): string {
    return etat ? ETAT_PRODUIT_LABELS[etat] : 'Bon état';
  }

  etatVariant(etat: AnnonceResponse['etat']): BadgeVariant {
    switch (etat) {
      case 'RESERVEE':
        return 'warning';
      case 'VENDUE':
        return 'neutral';
      default:
        return 'accent';
    }
  }
}
