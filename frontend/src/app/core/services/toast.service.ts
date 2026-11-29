import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: number;
  type: ToastType;
  title?: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<ToastItem[]>([]);

  show(type: ToastType, message: string, title?: string, durationMs = 4500): number {
    const id = this.nextId++;
    this.toasts.update((items) => [...items, { id, type, title, message }]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
    return id;
  }

  success(message: string, title = 'Succès'): number {
    return this.show('success', message, title);
  }

  error(message: string, title = 'Erreur'): number {
    return this.show('error', message, title, 6000);
  }

  info(message: string, title = 'Information'): number {
    return this.show('info', message, title);
  }

  warning(message: string, title = 'Attention'): number {
    return this.show('warning', message, title, 5500);
  }

  dismiss(id: number): void {
    this.toasts.update((items) => items.filter((item) => item.id !== id));
  }

  clear(): void {
    this.toasts.set([]);
  }
}
