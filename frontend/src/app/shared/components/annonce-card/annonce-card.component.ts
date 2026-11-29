import { CommonModule } from '@angular/common';
import { Component, Input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnnonceResponse } from '../../../core/models/api.models';
import { BadgeComponent, BadgeVariant } from '../badge/badge.component';

@Component({
  selector: 'cm-annonce-card',
  standalone: true,
  imports: [CommonModule, RouterLink, BadgeComponent],
  template: `
    <article
      class="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-elevated dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary-800"
    >
      <a [routerLink]="['/annonces', annonce.id]" class="relative block aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
        @if (primaryPhotoUrl && !imageBroken()) {
          <img
            [src]="primaryPhotoUrl"
            [alt]="annonce.titre"
            loading="lazy"
            (error)="imageBroken.set(true)"
            class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        } @else {
          <div class="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
            <svg class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 20.25h16.5a1.5 1.5 0 001.5-1.5V6.75a1.5 1.5 0 00-1.5-1.5H3.75a1.5 1.5 0 00-1.5 1.5v12a1.5 1.5 0 001.5 1.5z"
              />
            </svg>
            <span class="text-xs font-medium">Aperçu indisponible</span>
          </div>
        }

        <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <cm-badge variant="neutral" size="sm">{{ annonce.categorie.libelle }}</cm-badge>
          @if (showModerationBadge && annonce.statutModeration !== 'VALIDEE') {
            <cm-badge [variant]="moderationVariant" size="sm">
              {{ moderationLabel }}
            </cm-badge>
          }
        </div>

        @if (annonce.etat !== 'DISPONIBLE') {
          <div class="absolute right-3 top-3">
            <cm-badge [variant]="etatVariant" size="sm">{{ etatLabel }}</cm-badge>
          </div>
        }
      </a>

      <div class="flex flex-1 flex-col p-4">
        <div class="flex items-start justify-between gap-2">
          <a
            [routerLink]="['/annonces', annonce.id]"
            class="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 transition-colors hover:text-primary-600 dark:text-slate-100 dark:hover:text-primary-400"
          >
            {{ annonce.titre }}
          </a>
        </div>

        <p class="mt-2 text-lg font-extrabold tracking-tight text-accent-600 dark:text-accent-400">
          {{ formattedPrix }}
        </p>

        <div class="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span class="truncate font-medium">{{ annonce.vendeur.nom }}</span>
          <span class="shrink-0">{{ relativeDate }}</span>
        </div>
      </div>
    </article>
  `,
})
export class AnnonceCardComponent {
  @Input({ required: true }) annonce!: AnnonceResponse;
  @Input() showModerationBadge = false;

  readonly imageBroken = signal(false);

  get primaryPhotoUrl(): string | null {
    if (!this.annonce?.photos?.length) {
      return null;
    }
    const sorted = [...this.annonce.photos].sort((a, b) => a.ordre - b.ordre);
    return sorted[0]?.url ?? null;
  }

  get formattedPrix(): string {
    return `${new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(this.annonce.prix)} DH`;
  }

  get relativeDate(): string {
    const date = new Date(this.annonce.datePublication);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
    if (diffHours < 1) return "À l'instant";
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `Il y a ${diffDays} j`;
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
  }

  get etatLabel(): string {
    switch (this.annonce.etat) {
      case 'RESERVEE':
        return 'Réservée';
      case 'VENDUE':
        return 'Vendue';
      default:
        return 'Disponible';
    }
  }

  get etatVariant(): BadgeVariant {
    switch (this.annonce.etat) {
      case 'RESERVEE':
        return 'warning';
      case 'VENDUE':
        return 'neutral';
      default:
        return 'accent';
    }
  }

  get moderationLabel(): string {
    switch (this.annonce.statutModeration) {
      case 'EN_ATTENTE':
        return 'En attente';
      case 'REJETEE':
        return 'Rejetée';
      default:
        return 'Validée';
    }
  }

  get moderationVariant(): BadgeVariant {
    switch (this.annonce.statutModeration) {
      case 'EN_ATTENTE':
        return 'warning';
      case 'REJETEE':
        return 'danger';
      default:
        return 'accent';
    }
  }
}
