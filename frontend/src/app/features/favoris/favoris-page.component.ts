import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavorisService } from '../../core/services/favoris.service';
import { AnnonceCardComponent } from '../../shared/components/annonce-card/annonce-card.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'cm-favoris-page',
  standalone: true,
  imports: [CommonModule, RouterLink, AnnonceCardComponent, ButtonComponent, EmptyStateComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-6 dark:border-slate-800">
        <div>
          <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Mes favoris
          </h1>
          <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Retrouvez rapidement les articles que vous avez enregistrés sur CampusMarket ENSIASD.
          </p>
        </div>

        <div class="flex items-center gap-3">
          @if (favorisService.favorisCount() > 0) {
            <cm-button variant="outline" size="sm" (clicked)="favorisService.clearFavoris()">
              Vider les favoris
            </cm-button>
          }
          <a routerLink="/catalogue">
            <cm-button variant="primary" size="sm">Explorer le catalogue</cm-button>
          </a>
        </div>
      </div>

      <div class="mt-8">
        @if (favorisService.favorisCount() === 0) {
          <cm-empty-state
            title="Aucun article en favori"
            description="Cliquez sur le cœur d'une annonce pour la sauvegarder ici et la retrouver facilement."
            actionLabel="Découvrir les annonces"
            (action)="goCatalogue()"
          />
        } @else {
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @for (annonce of favorisService.favoris(); track annonce.id) {
              <cm-annonce-card [annonce]="annonce" />
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class FavorisPageComponent {
  readonly favorisService = inject(FavorisService);

  goCatalogue(): void {
    window.location.href = '/catalogue';
  }
}
