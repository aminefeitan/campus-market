import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'cm-forbidden-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonComponent],
  template: `
    <div class="mx-auto flex min-h-[calc(100vh-14rem)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
        <svg class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>
      <p class="mt-5 text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">Erreur 403</p>
      <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Accès refusé
      </h1>
      <p class="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        Vous ne disposez pas des droits nécessaires pour consulter cette page.
      </p>
      <div class="mt-7 flex gap-3">
        <a routerLink="/">
          <cm-button variant="primary" size="md">Retour à l'accueil</cm-button>
        </a>
        <a routerLink="/catalogue">
          <cm-button variant="outline" size="md">Voir le catalogue</cm-button>
        </a>
      </div>
    </div>
  `,
})
export class ForbiddenPageComponent {}
