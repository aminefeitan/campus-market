import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  UpdateProfilRequest,
  UtilisateurResponse,
  applyServerErrorsToForm,
  extractApiError,
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { InputComponent } from '../../shared/components/input/input.component';
import { SelectComponent, SelectOption } from '../../shared/components/select/select.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  DashboardLayoutComponent,
  SidebarNavItem,
} from '../../shared/layout/dashboard-layout/dashboard-layout.component';

const PHONE_PATTERN = /^[+0-9\s.-]{6,25}$/;

@Component({
  selector: 'cm-profil-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DashboardLayoutComponent,
    ButtonComponent,
    InputComponent,
    SelectComponent,
    BadgeComponent,
    SkeletonComponent,
  ],
  template: `
    <cm-dashboard-layout [sidebarTitle]="sidebarTitle()" [navItems]="navItems()">
      <div class="space-y-6">
        <div class="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
            <div>
              <h1 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Mon profil
              </h1>
              <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Mettez à jour vos coordonnées visibles sur vos annonces.
              </p>
            </div>
            @if (profil(); as user) {
              <cm-badge [variant]="user.role === 'ROLE_ADMIN' ? 'primary' : 'accent'">
                {{ user.role === 'ROLE_ADMIN' ? 'Administrateur' : 'Étudiant ENSIASD' }}
              </cm-badge>
            }
          </div>

          @if (loading()) {
            <div class="mt-6 space-y-4">
              <cm-skeleton type="lines" [rows]="4" />
            </div>
          } @else {
            @if (profil(); as user) {
              <div class="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60 sm:grid-cols-2">
                <div>
                  <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Adresse e-mail</span>
                  <p class="mt-1 font-medium text-slate-900 dark:text-slate-100">{{ user.email }}</p>
                </div>
                <div>
                  <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Membre depuis</span>
                  <p class="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {{ formatDate(user.dateInscription) }}
                  </p>
                </div>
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

            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-6 space-y-5" novalidate>
              <div class="grid gap-5 sm:grid-cols-2">
                <cm-input
                  label="Nom complet"
                  placeholder="Votre nom"
                  [required]="true"
                  formControlName="nom"
                  [error]="fieldError('nom')"
                />

                <cm-input
                  label="Téléphone"
                  type="tel"
                  placeholder="+212 6 12 34 56 78"
                  [required]="true"
                  formControlName="telephone"
                  [error]="fieldError('telephone')"
                />
              </div>

              @if (authService.isEtudiant()) {
                <div class="grid gap-5 sm:grid-cols-2">
                  <cm-select
                    label="Filière"
                    placeholder="Sélectionnez votre filière"
                    [options]="filiereOptions"
                    formControlName="filiere"
                    [error]="fieldError('filiere')"
                  />

                  <cm-select
                    label="Année scolaire"
                    placeholder="Sélectionnez votre année"
                    [options]="anneeOptions"
                    formControlName="anneeScolaire"
                    [error]="fieldError('anneeScolaire')"
                  />
                </div>
              }

              <div class="flex justify-end pt-2">
                <cm-button type="submit" variant="primary" size="md" [loading]="saving()">
                  Enregistrer les modifications
                </cm-button>
              </div>
            </form>
          }
        </div>
      </div>
    </cm-dashboard-layout>
  `,
})
export class ProfilPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly bannerError = signal<string | null>(null);
  readonly profil = signal<UtilisateurResponse | null>(null);

  readonly sidebarTitle = computed(() =>
    this.authService.isAdmin() ? 'Administration' : 'Espace étudiant'
  );

  readonly navItems = computed<SidebarNavItem[]>(() => {
    if (this.authService.isAdmin()) {
      return [
        { label: 'Modération & Stats', route: '/admin' },
        { label: 'Mon profil', route: '/profil', exact: true },
      ];
    }
    return [
      { label: 'Tableau de bord', route: '/dashboard' },
      { label: 'Mes annonces', route: '/mes-annonces' },
      { label: 'Publier une annonce', route: '/publier' },
      { label: 'Mon profil', route: '/profil', exact: true },
    ];
  });

  readonly filiereOptions: SelectOption[] = [
    { value: 'Génie Logiciel & SI', label: 'Génie Logiciel & SI' },
    { value: 'Data Science & IA', label: 'Data Science & IA' },
    { value: 'Cybersécurité & Réseaux', label: 'Cybersécurité & Réseaux' },
    { value: 'Systèmes Embarqués', label: 'Systèmes Embarqués' },
    { value: 'Management & Systèmes', label: 'Management & Systèmes' },
    { value: 'Classes Préparatoires / Tronc Commun', label: 'Tronc Commun' },
  ];

  readonly anneeOptions: SelectOption[] = [
    { value: '1ère année', label: '1ère année' },
    { value: '2ème année', label: '2ème année' },
    { value: '3ème année', label: '3ème année' },
    { value: 'Master / Mastère', label: 'Master / Mastère' },
  ];

  readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    telephone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    filiere: ['', [Validators.maxLength(80)]],
    anneeScolaire: ['', [Validators.maxLength(30)]],
  });

  ngOnInit(): void {
    this.authService.getProfil().subscribe({
      next: (user) => {
        this.profil.set(user);
        this.form.patchValue({
          nom: user.nom,
          telephone: user.telephone,
          filiere: user.filiere ?? '',
          anneeScolaire: user.anneeScolaire ?? '',
        });
        this.loading.set(false);
      },
      error: (err) => {
        const apiError = extractApiError(err, 'Impossible de charger votre profil.');
        this.bannerError.set(apiError.message);
        this.loading.set(false);
      },
    });
  }

  fieldError(controlName: 'nom' | 'telephone' | 'filiere' | 'anneeScolaire'): string | null {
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
      return 'Le nom doit contenir au moins 2 caractères.';
    }
    if (control.hasError('pattern')) {
      return 'Le numéro de téléphone est invalide.';
    }
    return null;
  }

  formatDate(isoDate: string): string {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  onSubmit(): void {
    this.bannerError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: UpdateProfilRequest = {
      nom: raw.nom.trim(),
      telephone: raw.telephone.trim(),
      filiere: this.authService.isEtudiant() ? raw.filiere || null : null,
      anneeScolaire: this.authService.isEtudiant() ? raw.anneeScolaire || null : null,
    };

    this.saving.set(true);
    this.authService.updateProfil(payload).subscribe({
      next: (updated) => {
        this.profil.set(updated);
        this.saving.set(false);
        this.toastService.success('Votre profil a été mis à jour.', 'Profil enregistré');
      },
      error: (err) => {
        this.saving.set(false);
        const apiError = extractApiError(err, 'Impossible de mettre à jour votre profil.');
        const unmapped = applyServerErrorsToForm(this.form, apiError);
        this.bannerError.set(unmapped[0] ?? apiError.message);
      },
    });
  }
}
