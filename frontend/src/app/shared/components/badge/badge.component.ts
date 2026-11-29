import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type BadgeVariant = 'primary' | 'accent' | 'warning' | 'danger' | 'neutral';
export type BadgeSize = 'sm' | 'md';

@Component({
  selector: 'cm-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span [class]="computedClasses">
      <ng-content />
    </span>
  `,
})
export class BadgeComponent {
  @Input() variant: BadgeVariant = 'neutral';
  @Input() size: BadgeSize = 'md';

  get computedClasses(): string {
    const base = 'inline-flex items-center gap-1 font-semibold rounded-full whitespace-nowrap';
    const sizes: Record<BadgeSize, string> = {
      sm: 'px-2 py-0.5 text-[11px]',
      md: 'px-2.5 py-1 text-xs',
    };
    const variants: Record<BadgeVariant, string> = {
      primary:
        'bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-200 dark:bg-primary-950/60 dark:text-primary-300 dark:ring-primary-800',
      accent:
        'bg-accent-50 text-accent-700 ring-1 ring-inset ring-accent-200 dark:bg-accent-950/60 dark:text-accent-300 dark:ring-accent-800',
      warning:
        'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
      danger:
        'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800',
      neutral:
        'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    };
    return `${base} ${sizes[this.size]} ${variants[this.variant]}`;
  }
}
