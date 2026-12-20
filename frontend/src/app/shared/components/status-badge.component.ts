import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-pill" [ngClass]="variantClass">
      <span class="dot"></span>
      {{ label }}
    </span>
  `,
  styles: [`
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: var(--radius-pill);
      font-size: var(--text-xs);
      font-weight: 600;
      letter-spacing: 0.02em;
      white-space: nowrap;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      opacity: 0.85;
    }
    .sage {
      background: var(--accent-sage-soft);
      color: var(--accent-sage-text);
    }
    .sand {
      background: var(--accent-sand-soft);
      color: var(--accent-sand-text);
    }
    .blush {
      background: var(--accent-blush-soft);
      color: var(--accent-blush-text);
    }
    .clay {
      background: var(--accent-clay-soft);
      color: var(--accent-clay-text);
    }
    .mist {
      background: var(--accent-mist-soft);
      color: var(--accent-mist-text);
    }
  `]
})
export class StatusBadgeComponent {
  @Input({ required: true }) status = '';
  @Input() customLabel?: string;

  get label(): string {
    if (this.customLabel) return this.customLabel;
    return this.status.replace(/_/g, ' ');
  }

  get variantClass(): string {
    switch ((this.status || '').toUpperCase()) {
      case 'ACTIVE':
      case 'APPROVED':
      case 'ACCEPTED':
      case 'RECEIVED':
      case 'TRUE':
        return 'sage';
      case 'DRAFT':
      case 'SUBMITTED':
      case 'PARTIALLY_RECEIVED':
        return 'sand';
      case 'UNDER_REVIEW':
      case 'IN_REVIEW':
        return 'clay';
      case 'ISSUED':
      case 'CLOSED':
        return 'mist';
      case 'REJECTED':
      case 'CANCELLED':
      case 'DELAYED':
      case 'OVERDUE':
      case 'EXPIRED':
      case 'INACTIVE':
      case 'FALSE':
        return 'blush';
      default:
        return 'mist';
    }
  }
}
