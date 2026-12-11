import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { applyServerErrorsToForm, extractApiError } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { InputComponent } from '../../shared/components/input/input.component';

@Component({
  selector: 'cm-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, ButtonComponent, InputComponent],
  template: `
    <div class="mx-auto flex min-h-[calc(100vh-12rem)] max-w-7xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-elevated dark:border-slate-800 dark:bg-slate-900 md:grid-cols-5">
        <div class="hidden flex-col justify-between bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-900 p-8 text-white md:col-span-2 md:flex">
          <div>
            <span class="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              CampusMarket ENSIASD
            </span>
            <h1 class="mt-6 text-2xl font-extrabold leading-tight">
              Bon retour sur le marché étudiant
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-primary-100">
              Connectez-vous pour gérer vos annonces, réserver des articles sur le campus ou accéder à votre tableau de bord.
            </p>
          </div>

          <div class="space-y-3 rounded-2xl bg-white/10 p-4 text-xs text-primary-50 backdrop-blur-sm">
            <p class="font-semibold text-white">Échanges 100 % campus</p>
            <p>Comptes vérifiés par l'équipe CampusMarket, modération active et transaction directe entre étudiants.</p>
          </div>
        </div>

        <div class="p-6 sm:p-10 md:col-span-3">
          <div>
            <h2 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Connexion
            </h2>
            <p class="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Accédez à votre espace CampusMarket.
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
            <div>
              <cm-input
                label="Adresse e-mail"
                type="email"
                placeholder="prenom.nom@ensiasd.ma"
                autocomplete="email"
                [required]="true"
                formControlName="email"
                [error]="fieldError('email')"
              />
            </div>

            <div>
              <cm-input
                label="Mot de passe"
                type="password"
                placeholder="Votre mot de passe"
                autocomplete="current-password"
                [required]="true"
                formControlName="motDePasse"
                [error]="fieldError('motDePasse')"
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
                Se connecter
              </cm-button>
            </div>
          </form>

          <p class="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            Pas encore de compte étudiant ?
            <a routerLink="/inscription" class="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400">
              Créer un compte
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly bannerError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required]],
  });

  fieldError(controlName: 'email' | 'motDePasse'): string | null {
    const control = this.form.controls[controlName];
    if (!control.touched && !control.dirty) {
      return null;
    }
    if (control.hasError('server')) {
      return control.getError('server') as string;
    }
    if (control.hasError('required')) {
      return controlName === 'email'
        ? "L'adresse e-mail est obligatoire."
        : 'Le mot de passe est obligatoire.';
    }
    if (control.hasError('email')) {
      return "Format d'adresse e-mail invalide.";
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
    this.authService.login(this.form.getRawValue()).subscribe({
      next: (user) => {
        this.submitting.set(false);
        this.toastService.success(`Bienvenue, ${user.nom} !`, 'Connexion réussie');
        const target = this.resolveSafeReturnUrl(user.role === 'ROLE_ADMIN');
        void this.router.navigateByUrl(target);
      },
      error: (err) => {
        this.submitting.set(false);
        const apiError = extractApiError(err, 'E-mail ou mot de passe incorrect');
        applyServerErrorsToForm(this.form, apiError);
        this.bannerError.set(apiError.message);
      },
    });
  }

  private resolveSafeReturnUrl(isAdmin: boolean): string {
    const raw = this.route.snapshot.queryParamMap.get('returnUrl');
    if (raw && raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/connexion')) {
      return raw;
    }
    return isAdmin ? '/admin' : '/';
  }
}
