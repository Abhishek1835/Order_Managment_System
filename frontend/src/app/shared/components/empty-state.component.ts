import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state">
      <div class="empty-icon">
        <span class="material-icons-round">{{ icon }}</span>
      </div>
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      <div class="empty-action">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .empty-state {
      text-align: center;
      padding: var(--space-7) var(--space-5);
      background: var(--surface);
      border: 1px dashed var(--border-strong);
      border-radius: var(--radius-card);
    }
    .empty-icon {
      width: 56px;
      height: 56px;
      margin: 0 auto var(--space-3);
      border-radius: 16px;
      background: var(--surface-alt);
      color: var(--primary);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .empty-icon .material-icons-round {
      font-size: 28px;
    }
    h3 {
      font-family: var(--font-display);
      font-size: var(--text-lg);
      margin-bottom: 6px;
    }
    p {
      color: var(--text-muted);
      margin: 0 auto var(--space-4);
      max-width: 380px;
      font-size: var(--text-sm);
    }
  `]
})
export class EmptyStateComponent {
  @Input() icon = 'inventory_2';
  @Input() title = 'No records found';
  @Input() message = 'Try adjusting your search or filter, or create a new record.';
}
