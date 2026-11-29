import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'cm-confirm-modal',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'cm-confirm-title'"
      >
        <div
          class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          (click)="onBackdropClick()"
        ></div>

        <div
          class="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-elevated animate-slide-up dark:border-slate-800 dark:bg-slate-900"
        >
          <div class="flex items-start gap-4">
            <div
              [class]="
                danger
                  ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                  : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/60 dark:text-primary-400'
              "
            >
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>
            <div class="flex-1">
              <h3 id="cm-confirm-title" class="text-base font-bold text-slate-900 dark:text-white">
                {{ title }}
              </h3>
              <p class="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {{ message }}
              </p>
            </div>
          </div>

          <div class="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <cm-button variant="outline" size="md" [disabled]="loading" (clicked)="cancelled.emit()">
              {{ cancelLabel }}
            </cm-button>
            <cm-button
              [variant]="danger ? 'danger' : 'primary'"
              size="md"
              [loading]="loading"
              (clicked)="confirmed.emit()"
            >
              {{ confirmLabel }}
            </cm-button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmModalComponent {
  @Input() open = false;
  @Input() title = 'Confirmer cette action';
  @Input() message = 'Êtes-vous sûr de vouloir continuer ?';
  @Input() confirmLabel = 'Confirmer';
  @Input() cancelLabel = 'Annuler';
  @Input() danger = false;
  @Input() loading = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && !this.loading) {
      this.cancelled.emit();
    }
  }

  onBackdropClick(): void {
    if (!this.loading) {
      this.cancelled.emit();
    }
  }
}
