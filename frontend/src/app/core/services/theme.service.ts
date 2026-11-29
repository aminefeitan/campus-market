import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'cm-theme';

  readonly isDark = signal<boolean>(false);

  constructor() {
    this.restoreTheme();
  }

  toggle(): void {
    this.setDark(!this.isDark());
  }

  setDark(dark: boolean): void {
    this.isDark.set(dark);
    const root = this.document.documentElement;
    if (dark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(this.storageKey, dark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in private browsing mode
    }
  }

  private restoreTheme(): void {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved === 'dark') {
        this.setDark(true);
        return;
      }
      if (saved === 'light') {
        this.setDark(false);
        return;
      }
      const prefersDark =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.setDark(prefersDark);
    } catch {
      this.setDark(false);
    }
  }
}
