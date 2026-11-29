import { CommonModule } from '@angular/common';
import { Component, Input, forwardRef, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextInputId = 1;

@Component({
  selector: 'cm-input',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="w-full">
      @if (label) {
        <label
          [for]="inputId"
          class="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          <span>
            {{ label }}
            @if (required) {
              <span class="text-rose-500" aria-hidden="true">*</span>
            }
          </span>
        </label>
      }

      <div class="relative">
        <input
          [id]="inputId"
          [type]="effectiveType"
          [value]="value"
          [placeholder]="placeholder"
          [disabled]="isDisabled"
          [attr.autocomplete]="autocomplete || null"
          [attr.min]="min ?? null"
          [attr.max]="max ?? null"
          [attr.step]="step ?? null"
          [attr.aria-invalid]="!!error"
          [attr.aria-describedby]="error ? inputId + '-error' : hint ? inputId + '-hint' : null"
          (input)="onInput($event)"
          (blur)="onTouched()"
          [class]="inputClasses"
        />

        @if (type === 'password') {
          <button
            type="button"
            (click)="togglePasswordVisibility()"
            [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
            class="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            @if (showPassword()) {
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                />
              </svg>
            } @else {
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            }
          </button>
        }
      </div>

      @if (error) {
        <p [id]="inputId + '-error'" class="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {{ error }}
        </p>
      } @else if (hint) {
        <p [id]="inputId + '-hint'" class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {{ hint }}
        </p>
      }
    </div>
  `,
})
export class InputComponent implements ControlValueAccessor {
  readonly inputId = `cm-input-${nextInputId++}`;
  readonly showPassword = signal(false);

  @Input() label = '';
  @Input() placeholder = '';
  @Input() type: 'text' | 'email' | 'password' | 'tel' | 'number' | 'search' = 'text';
  @Input() error: string | null = null;
  @Input() hint: string | null = null;
  @Input() required = false;
  @Input() autocomplete = '';
  @Input() min: number | null = null;
  @Input() max: number | null = null;
  @Input() step: string | number | null = null;

  value = '';
  isDisabled = false;

  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  get effectiveType(): string {
    if (this.type === 'password' && this.showPassword()) {
      return 'text';
    }
    return this.type;
  }

  get inputClasses(): string {
    const base =
      'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800';
    const paddingRight = this.type === 'password' ? 'pr-10' : '';
    const border = this.error
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500'
      : 'border-slate-300 focus:border-primary-500 focus:ring-primary-500/20 dark:border-slate-700 dark:focus:border-primary-400';

    return `${base} ${paddingRight} ${border}`.trim();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.value = target.value;
    this.onChange(this.value);
  }

  writeValue(value: string | number | null): void {
    this.value = value !== null && value !== undefined ? String(value) : '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }
}
