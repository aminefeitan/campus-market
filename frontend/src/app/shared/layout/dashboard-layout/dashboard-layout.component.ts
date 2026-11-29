import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface SidebarNavItem {
  label: string;
  route: string;
  exact?: boolean;
}

@Component({
  selector: 'cm-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside class="space-y-4">
          <div class="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <h2 class="px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {{ sidebarTitle }}
            </h2>
            <nav class="mt-3 flex flex-col gap-1" [attr.aria-label]="sidebarTitle">
              @for (item of navItems; track item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="bg-primary-50 text-primary-700 font-semibold dark:bg-primary-950/60 dark:text-primary-300"
                  [routerLinkActiveOptions]="{ exact: !!item.exact }"
                  class="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {{ item.label }}
                </a>
              }
            </nav>
          </div>
        </aside>

        <section class="min-w-0">
          <ng-content />
        </section>
      </div>
    </div>
  `,
})
export class DashboardLayoutComponent {
  @Input() sidebarTitle = 'Espace personnel';
  @Input() navItems: SidebarNavItem[] = [];
}
