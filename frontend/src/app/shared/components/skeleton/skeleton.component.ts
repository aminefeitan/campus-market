import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'cm-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (type === 'card') {
      <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div class="aspect-[4/3] w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"></div>
        <div class="mt-3 space-y-2.5 px-1 pb-1">
          <div class="h-4 w-3/4 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-5 w-1/3 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
          <div class="flex items-center justify-between pt-1">
            <div class="h-3 w-1/2 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
            <div class="h-3 w-12 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
          </div>
        </div>
      </div>
    } @else if (type === 'kpi') {
      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div class="flex items-center justify-between">
          <div class="h-4 w-28 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-10 w-10 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"></div>
        </div>
        <div class="mt-4 h-8 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
        <div class="mt-2 h-3 w-36 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
      </div>
    } @else {
      <div class="space-y-2.5">
        @for (row of rowsArray; track row) {
          <div class="h-4 w-full animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
        }
      </div>
    }
  `,
})
export class SkeletonComponent {
  @Input() type: 'card' | 'kpi' | 'lines' = 'lines';
  @Input() rows = 3;

  get rowsArray(): number[] {
    return Array.from({ length: Math.max(1, this.rows) }, (_, index) => index);
  }
}
