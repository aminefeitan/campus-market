import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'cm-empty-state',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  template: `
    <div
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/60"
    >
      <div
        class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400"
      >
        <svg class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
      </div>
      <h3 class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ title }}</h3>
      <p class="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{{ description }}</p>

      @if (actionLabel) {
        <div class="mt-5">
          <cm-button variant="outline" size="md" (clicked)="action.emit()">
            {{ actionLabel }}
          </cm-button>
        </div>
      }
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() title = 'Aucun élément trouvé';
  @Input() description = 'Essayez de modifier vos critères ou revenez plus tard.';
  @Input() actionLabel = '';
  @Output() action = new EventEmitter<void>();
}
