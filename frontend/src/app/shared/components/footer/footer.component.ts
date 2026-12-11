import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'cm-footer',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <footer class="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div class="grid gap-8 md:grid-cols-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-xs font-extrabold text-white">
                CM
              </span>
              <span class="text-base font-extrabold text-slate-900 dark:text-white">
                CampusMarket ENSIASD
              </span>
            </div>
            <p class="mt-3 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              La plateforme d'achat et de vente de seconde main dédiée aux étudiants du campus ENSIASD.
            </p>
          </div>

          <div>
            <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Navigation</h4>
            <ul class="mt-3 space-y-2 text-sm">
              <li>
                <a routerLink="/" class="text-slate-600 hover:text-primary-600 dark:text-slate-300 dark:hover:text-primary-400">
                  Accueil
                </a>
              </li>
              <li>
                <a routerLink="/catalogue" class="text-slate-600 hover:text-primary-600 dark:text-slate-300 dark:hover:text-primary-400">
                  Explorer le catalogue
                </a>
              </li>
              <li>
                <a routerLink="/connexion" class="text-slate-600 hover:text-primary-600 dark:text-slate-300 dark:hover:text-primary-400">
                  Se connecter
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Confiance & Campus</h4>
            <p class="mt-3 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Échanges directs sur le campus sans intermédiaire bancaire. Chaque annonce est modérée par l'équipe CampusMarket.
            </p>
          </div>
        </div>

        <div class="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-400 dark:border-slate-800">
          © {{ year }} CampusMarket — ENSIASD · Projet Gestion de Projet & Génie Logiciel
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
