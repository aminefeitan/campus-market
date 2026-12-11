import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { applyServerErrorsToForm, extractApiError } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { InputComponent } from '../../shared/components/input/input.component';
import { SelectComponent, SelectOption } from '../../shared/components/select/select.component';

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;
const PHONE_PATTERN = /^[+0-9\s.-]{6,25}$/;

const passwordsMatchValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const pwd = group.get('motDePasse')?.value;
  const confirm = group.get('confirmationMotDePasse')?.value;
  if (!pwd || !confirm) {
    return null;
  }
  return pwd === confirm ? null : { passwordMismatch: true };
};

@Component({
  selector: 'cm-register-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ButtonComponent, InputComponent, SelectComponent],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-elevated dark:border-slate-800 dark:bg-slate-900 sm:p-10">
        <div class="border-b border-slate-100 pb-6 dark:border-slate-800">
          <span class="inline-flex rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-950/60 dark:text-primary-300">
            Compte étudiant ENSIASD
          </span>
          <h1 class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Créer un compte CampusMarket
          </h1>
          <p class="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Un seul compte vous permet à la fois d'acheter et de vendre des articles sur le campus.
          </p>
        </div>

        @if (bannerError()) {
          <div
            role="alert"
            class="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <svg class="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span>{{ bannerError() }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-6 space-y-5" novalidate>
          <div class="grid gap-5 sm:grid-cols-2">
            <cm-input
              label="Nom complet"
              placeholder="Ex. Salma Benali"
              autocomplete="name"
              [required]="true"
              formControlName="nom"
              [error]="fieldError('nom')"
            />

            <cm-input
              label="Téléphone"
              type="tel"
              placeholder="+212 6 12 34 56 78"
              autocomplete="tel"
              [required]="true"
              formControlName="telephone"
              [error]="fieldError('telephone')"
            />
          </div>

          <cm-input
            label="Adresse e-mail universitaire ou personnelle"
            type="email"
            placeholder="salma.benali@ensiad.ma"
            autocomplete="email"
            [required]="true"
            formControlName="email"
            [error]="fieldError('email')"
          />

          <div class="grid gap-5 sm:grid-cols-2">
            <cm-select
              label="Filière"
              placeholder="Sélectionnez votre filière"
              [options]="filiereOptions"
              [required]="true"
              formControlName="filiere"
              [error]="fieldError('filiere')"
            />

            <cm-select
              label="Année scolaire"
              placeholder="Sélectionnez votre année"
              [options]="anneeOptions"
              [required]="true"
              formControlName="anneeScolaire"
              [error]="fieldError('anneeScolaire')"
            />
          </div>

          <div class="grid gap-5 sm:grid-cols-2">
            <cm-input
              label="Mot de passe"
              type="password"
              placeholder="Minimum 8 caractères"
              autocomplete="new-password"
              hint="Au moins 8 caractères, dont une lettre et un chiffre."
              [required]="true"
              formControlName="motDePasse"
              [error]="fieldError('motDePasse')"
            />

            <cm-input
              label="Confirmer le mot de passe"
              type="password"
              placeholder="Répétez le mot de passe"
              autocomplete="new-password"
              [required]="true"
              formControlName="confirmationMotDePasse"
              [error]="confirmationError()"
            />
          </div>

          <div class="pt-2">
            <cm-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="submitting()"
            >
              Créer mon compte étudiant
            </cm-button>
          </div>
        </form>

        <p class="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          Déjà inscrit ?
          <a routerLink="/connexion" class="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
            Se connecter
          </a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly bannerError = signal<string | null>(null);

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

  readonly form = this.fb.nonNullable.group(
    {
      nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(180)]],
      telephone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
      filiere: ['', [Validators.required, Validators.maxLength(80)]],
      anneeScolaire: ['', [Validators.required, Validators.maxLength(30)]],
      motDePasse: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
      confirmationMotDePasse: ['', [Validators.required]],
    },
    { validators: [passwordsMatchValidator] }
  );

  fieldError(
    controlName: 'nom' | 'email' | 'telephone' | 'filiere' | 'anneeScolaire' | 'motDePasse'
  ): string | null {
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
    if (control.hasError('email')) {
      return "Format d'adresse e-mail invalide.";
    }
    if (control.hasError('minlength')) {
      return 'Ce champ doit contenir au moins 2 caractères.';
    }
    if (control.hasError('pattern')) {
      if (controlName === 'motDePasse') {
        return 'Le mot de passe doit contenir au moins 8 caractères dont une lettre et un chiffre.';
      }
      if (controlName === 'telephone') {
        return 'Le numéro de téléphone est invalide.';
      }
    }
    return null;
  }

  confirmationError(): string | null {
    const control = this.form.controls.confirmationMotDePasse;
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('server')) {
      return control.getError('server') as string;
    }
    if (control.hasError('required')) {
      return 'La confirmation du mot de passe est obligatoire.';
    }
    if (this.form.hasError('passwordMismatch')) {
      return 'Les deux mots de passe ne correspondent pas.';
    }
    return null;
  }

  onSubmit(): void {
    this.bannerError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.authService.register(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.toastService.success(
          'Compte créé avec succès ! Vous pouvez maintenant vous connecter.',
          'Inscription confirmée'
        );
        void this.router.navigate(['/connexion']);
      },
      error: (err) => {
        this.submitting.set(false);
        const apiError = extractApiError(err, "Impossible de finaliser l'inscription.");
        const unmapped = applyServerErrorsToForm(this.form, apiError);
        this.bannerError.set(unmapped[0] ?? apiError.message);
      },
    });
  }
}
