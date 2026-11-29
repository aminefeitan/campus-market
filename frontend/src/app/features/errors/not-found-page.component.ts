import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'cm-not-found-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonComponent],
  template: `
    <div class="mx-auto flex min-h-[calc(100vh-14rem)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p class="text-xs font-bold uppercase tracking-widest text-primary-600 dark:text-primary-400">Erreur 404</p>
      <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Page introuvable
      </h1>
      <p class="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        L'adresse demandée n'existe pas ou a été déplacée.
      </p>
      <div class="mt-7">
        <a routerLink="/">
          <cm-button variant="primary" size="md">Revenir à l'accueil</cm-button>
        </a>
      </div>
    </div>
  `,
})
export class NotFoundPageComponent {}
