import { CommonModule } from '@angular/common';
import { Component, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface SelectOption {
  value: string | number;
  label: string;
}

let nextSelectId = 1;

@Component({
  selector: 'cm-select',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectComponent),
      multi: true,
    },
  ],
  template: `
    <div class="w-full">
      @if (label) {
        <label
          [for]="selectId"
          class="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {{ label }}
          @if (required) {
            <span class="text-rose-500" aria-hidden="true">*</span>
          }
        </label>
      }

      <select
        [id]="selectId"
        [value]="value"
        [disabled]="isDisabled"
        [attr.aria-invalid]="!!error"
        [attr.aria-describedby]="error ? selectId + '-error' : hint ? selectId + '-hint' : null"
        (change)="onSelectChange($event)"
        (blur)="onTouched()"
        [class]="selectClasses"
      >
        @if (placeholder) {
          <option value="">{{ placeholder }}</option>
        }
        @for (opt of options; track opt.value) {
          <option [value]="opt.value">{{ opt.label }}</option>
        }
      </select>

      @if (error) {
        <p [id]="selectId + '-error'" class="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {{ error }}
        </p>
      } @else if (hint) {
        <p [id]="selectId + '-hint'" class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {{ hint }}
        </p>
      }
    </div>
  `,
})
export class SelectComponent implements ControlValueAccessor {
  readonly selectId = `cm-select-${nextSelectId++}`;

  @Input() label = '';
  @Input() placeholder = '';
  @Input() options: SelectOption[] = [];
  @Input() error: string | null = null;
  @Input() hint: string | null = null;
  @Input() required = false;

  value = '';
  isDisabled = false;

  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  get selectClasses(): string {
    const base =
      'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:bg-slate-900 dark:text-slate-100 dark:disabled:bg-slate-800';
    const border = this.error
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500'
      : 'border-slate-300 focus:border-primary-500 focus:ring-primary-500/20 dark:border-slate-700 dark:focus:border-primary-400';

    return `${base} ${border}`;
  }

  onSelectChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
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
