import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="field-wrap">
      <label class="field-label">
        {{ label }}
        <span class="req-mark" *ngIf="required">*</span>
      </label>
      <ng-content></ng-content>
      <span class="field-hint" *ngIf="hint && !error">{{ hint }}</span>
      <span class="field-error" *ngIf="error">{{ error }}</span>
    </div>
  `,
  styles: [`
    .field-wrap {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .field-label {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--text);
      letter-spacing: 0.02em;
    }
    .req-mark {
      color: var(--accent-blush-text);
      margin-left: 2px;
    }
    .field-hint {
      font-size: 12px;
      color: var(--text-muted);
    }
    .field-error {
      font-size: 12px;
      color: #9C4E3C;
      font-weight: 500;
    }
  `]
})
export class FormFieldComponent {
  @Input({ required: true }) label = '';
  @Input() required = false;
  @Input() hint?: string;
  @Input() error?: string | null;
}
