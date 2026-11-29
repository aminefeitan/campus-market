import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastItem, ToastService, ToastType } from '../../../core/services/toast.service';

@Component({
  selector: 'cm-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:bottom-6 sm:right-6 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [class]="containerClasses(toast)"
          role="status"
        >
          <div class="flex items-start gap-3">
            <span [class]="dotClasses(toast.type)" aria-hidden="true"></span>
            <div class="flex-1 text-sm">
              @if (toast.title) {
                <p class="font-semibold text-slate-900 dark:text-white">{{ toast.title }}</p>
              }
              <p class="text-slate-600 dark:text-slate-300">{{ toast.message }}</p>
            </div>
            <button
              type="button"
              (click)="toastService.dismiss(toast.id)"
              aria-label="Fermer la notification"
              class="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  containerClasses(toast: ToastItem): string {
    const borders: Record<ToastType, string> = {
      success: 'border-accent-200 dark:border-accent-800',
      error: 'border-rose-200 dark:border-rose-800',
      warning: 'border-amber-200 dark:border-amber-800',
      info: 'border-primary-200 dark:border-primary-800',
    };
    return `pointer-events-auto rounded-2xl border bg-white/95 p-4 shadow-elevated backdrop-blur-md animate-slide-up dark:bg-slate-900/95 ${borders[toast.type]}`;
  }

  dotClasses(type: ToastType): string {
    const colors: Record<ToastType, string> = {
      success: 'bg-accent-500',
      error: 'bg-rose-500',
      warning: 'bg-amber-500',
      info: 'bg-primary-500',
    };
    return `mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${colors[type]}`;
  }
}
