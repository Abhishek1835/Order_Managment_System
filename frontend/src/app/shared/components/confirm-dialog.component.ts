import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary' | 'sage';
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule],
  template: `
    <div class="dialog-box">
      <div class="dialog-head">
        <span class="dialog-icon material-icons-round" [ngClass]="data.tone || 'danger'">
          {{ data.tone === 'sage' ? 'check_circle' : data.tone === 'primary' ? 'help_outline' : 'warning_amber' }}
        </span>
        <h2>{{ data.title }}</h2>
      </div>
      <p class="dialog-message">{{ data.message }}</p>
      <div class="dialog-actions">
        <button type="button" class="btn-secondary-soft" (click)="dialogRef.close(false)">
          {{ data.cancelLabel || 'Cancel' }}
        </button>
        <button type="button"
                [ngClass]="data.tone === 'sage' ? 'btn-sage-soft' : data.tone === 'primary' ? 'btn-primary-soft' : 'btn-danger-soft'"
                (click)="dialogRef.close(true)">
          {{ data.confirmLabel || 'Confirm' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .dialog-box {
      padding: var(--space-5);
      min-width: 340px;
      max-width: 460px;
      background: var(--surface);
      color: var(--text);
    }
    .dialog-head {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      margin-bottom: var(--space-3);
    }
    .dialog-head h2 {
      font-family: var(--font-display);
      font-size: var(--text-lg);
      font-weight: 600;
    }
    .dialog-icon {
      font-size: 24px;
      padding: 8px;
      border-radius: 12px;
      background: var(--accent-blush-soft);
      color: var(--accent-blush-text);
    }
    .dialog-icon.primary {
      background: var(--primary-soft);
      color: var(--primary-hover);
    }
    .dialog-icon.sage {
      background: var(--accent-sage-soft);
      color: var(--accent-sage-text);
    }
    .dialog-message {
      margin: 0 0 var(--space-5);
      color: var(--text-muted);
      font-size: var(--text-sm);
      line-height: 1.6;
    }
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-2);
    }
  `]
})
export class ConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData
  ) {}
}
