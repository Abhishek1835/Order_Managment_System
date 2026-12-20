import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container" aria-live="polite">
      <div *ngFor="let t of toastService.toasts()"
           class="toast-item"
           [ngClass]="t.type">
        <span class="material-icons-round toast-icon">
          {{ t.type === 'success' ? 'check_circle' : t.type === 'error' ? 'error_outline' : t.type === 'warning' ? 'warning_amber' : 'info' }}
        </span>
        <div class="toast-body">
          <strong>{{ t.title }}</strong>
          <p>{{ t.message }}</p>
        </div>
        <button type="button" class="toast-close" (click)="toastService.dismiss(t.id)" aria-label="Dismiss notification">
          <span class="material-icons-round">close</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .toast-item {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 14px 16px;
      border-radius: var(--radius-card);
      background: var(--surface);
      border: 1px solid var(--border-strong);
      box-shadow: var(--shadow-dialog);
      animation: toastSlideIn 220ms var(--ease-out) both;
      color: var(--text);
    }
    .toast-item.success { border-left: 4px solid var(--accent-sage); }
    .toast-item.error { border-left: 4px solid var(--accent-blush); }
    .toast-item.warning { border-left: 4px solid var(--accent-sand); }
    .toast-item.info { border-left: 4px solid var(--accent-mist); }

    .toast-icon {
      font-size: 20px;
      margin-top: 1px;
    }
    .toast-item.success .toast-icon { color: var(--accent-sage-text); }
    .toast-item.error .toast-icon { color: var(--accent-blush-text); }
    .toast-item.warning .toast-icon { color: var(--accent-sand-text); }
    .toast-item.info .toast-icon { color: var(--accent-mist-text); }

    .toast-body {
      flex: 1;
      min-width: 0;
    }
    .toast-body strong {
      display: block;
      font-size: var(--text-sm);
      font-weight: 600;
    }
    .toast-body p {
      margin: 2px 0 0;
      font-size: var(--text-xs);
      color: var(--text-muted);
      line-height: 1.45;
    }
    .toast-close {
      background: none;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 2px;
      display: flex;
      border-radius: 6px;
    }
    .toast-close:hover {
      background: var(--surface-alt);
      color: var(--text);
    }
    .toast-close .material-icons-round {
      font-size: 16px;
    }
  `]
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
