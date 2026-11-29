import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { BadgeComponent } from '../badge/badge.component';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'cm-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ButtonComponent, BadgeComponent],
  template: `
    <header
      class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90"
    >
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div class="flex items-center gap-6">
          <a routerLink="/" class="flex items-center gap-2.5">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white shadow-soft"
            >
              <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                />
              </svg>
            </span>
            <div class="flex flex-col">
              <span class="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                Campus<span class="text-primary-600 dark:text-primary-400">Market</span>
              </span>
              <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                ENSIAD
              </span>
            </div>
          </a>

          <nav class="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
            <a
              routerLink="/"
              routerLinkActive="bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
              [routerLinkActiveOptions]="{ exact: true }"
              class="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Accueil
            </a>
            <a
              routerLink="/catalogue"
              routerLinkActive="bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
              class="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Catalogue
            </a>

            @if (authService.isEtudiant()) {
              <a
                routerLink="/mes-annonces"
                routerLinkActive="bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
                class="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Mes annonces
              </a>
              <a
                routerLink="/dashboard"
                routerLinkActive="bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
                class="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Tableau de bord
              </a>
            }

            @if (authService.isAdmin()) {
              <a
                routerLink="/admin"
                routerLinkActive="bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300"
                class="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Modération & Admin
              </a>
            }
          </nav>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            (click)="themeService.toggle()"
            [attr.aria-label]="themeService.isDark() ? 'Passer en mode clair' : 'Passer en mode sombre'"
            class="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            @if (themeService.isDark()) {
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
                />
              </svg>
            } @else {
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
                />
              </svg>
            }
          </button>

          @if (!authService.isAuthenticated()) {
            <div class="hidden items-center gap-2 sm:flex">
              <a routerLink="/connexion">
                <cm-button variant="ghost" size="sm">Connexion</cm-button>
              </a>
              <a routerLink="/inscription">
                <cm-button variant="primary" size="sm">S'inscrire</cm-button>
              </a>
            </div>
          } @else {
            <div class="hidden items-center gap-2.5 md:flex">
              @if (authService.isEtudiant()) {
                <a routerLink="/publier">
                  <cm-button variant="accent" size="sm">
                    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Publier
                  </cm-button>
                </a>
              }

              <a
                routerLink="/profil"
                class="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-primary-300 hover:bg-primary-50/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-primary-700"
              >
                <span
                  class="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-600 text-xs font-bold text-white"
                >
                  {{ authService.userInitials() }}
                </span>
                <span class="max-w-[130px] truncate">{{ authService.currentUser()?.nom }}</span>
                @if (authService.isAdmin()) {
                  <cm-badge variant="primary" size="sm">Admin</cm-badge>
                }
              </a>

              <cm-button variant="outline" size="sm" (clicked)="onLogout()">
                Déconnexion
              </cm-button>
            </div>
          }

          <button
            type="button"
            (click)="mobileOpen.set(!mobileOpen())"
            aria-label="Ouvrir le menu"
            [attr.aria-expanded]="mobileOpen()"
            class="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              @if (mobileOpen()) {
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              } @else {
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div class="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <div class="flex flex-col gap-1.5">
            <a
              routerLink="/"
              (click)="mobileOpen.set(false)"
              class="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Accueil
            </a>
            <a
              routerLink="/catalogue"
              (click)="mobileOpen.set(false)"
              class="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Catalogue
            </a>

            @if (authService.isEtudiant()) {
              <a
                routerLink="/publier"
                (click)="mobileOpen.set(false)"
                class="rounded-xl px-3 py-2.5 text-sm font-semibold text-accent-700 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-950/40"
              >
                + Publier une annonce
              </a>
              <a
                routerLink="/mes-annonces"
                (click)="mobileOpen.set(false)"
                class="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Mes annonces
              </a>
              <a
                routerLink="/dashboard"
                (click)="mobileOpen.set(false)"
                class="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Tableau de bord
              </a>
            }

            @if (authService.isAdmin()) {
              <a
                routerLink="/admin"
                (click)="mobileOpen.set(false)"
                class="rounded-xl px-3 py-2.5 text-sm font-medium text-primary-700 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-primary-950/40"
              >
                Modération & Admin
              </a>
            }

            @if (authService.isAuthenticated()) {
              <a
                routerLink="/profil"
                (click)="mobileOpen.set(false)"
                class="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Mon profil ({{ authService.currentUser()?.nom }})
              </a>
              <button
                type="button"
                (click)="onLogout()"
                class="mt-1 rounded-xl border border-rose-200 px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
              >
                Déconnexion
              </button>
            } @else {
              <div class="mt-2 grid grid-cols-2 gap-2">
                <a routerLink="/connexion" (click)="mobileOpen.set(false)">
                  <cm-button variant="outline" size="md" [fullWidth]="true">Connexion</cm-button>
                </a>
                <a routerLink="/inscription" (click)="mobileOpen.set(false)">
                  <cm-button variant="primary" size="md" [fullWidth]="true">S'inscrire</cm-button>
                </a>
              </div>
            }
          </div>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  readonly mobileOpen = signal(false);

  onLogout(): void {
    this.mobileOpen.set(false);
    this.authService.logout().subscribe(() => {
      this.toastService.info('Vous avez été déconnecté.', 'Déconnexion');
      void this.router.navigate(['/']);
    });
  }
}
