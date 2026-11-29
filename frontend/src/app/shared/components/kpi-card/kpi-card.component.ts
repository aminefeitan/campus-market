import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type KpiTone = 'primary' | 'accent' | 'warning' | 'danger' | 'neutral';

@Component({
  selector: 'cm-kpi-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition-shadow hover:shadow-card dark:border-slate-800 dark:bg-slate-900"
    >
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {{ label }}
          </p>
          <p class="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {{ value }}
          </p>
        </div>
        <div [class]="iconContainerClasses">
          <ng-content select="[kpiIcon]" />
          @if (!hasCustomIcon) {
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          }
        </div>
      </div>

      @if (subtitle) {
        <p class="mt-2.5 text-xs text-slate-500 dark:text-slate-400">{{ subtitle }}</p>
      }
    </div>
  `,
})
export class KpiCardComponent {
  @Input() label = '';
  @Input() value: string | number = '0';
  @Input() subtitle = '';
  @Input() tone: KpiTone = 'primary';
  @Input() hasCustomIcon = false;

  get iconContainerClasses(): string {
    const base = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl';
    const tones: Record<KpiTone, string> = {
      primary: 'bg-primary-50 text-primary-600 dark:bg-primary-950/70 dark:text-primary-400',
      accent: 'bg-accent-50 text-accent-600 dark:bg-accent-950/70 dark:text-accent-400',
      warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
      danger: 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400',
      neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    };
    return `${base} ${tones[this.tone]}`;
  }
}
