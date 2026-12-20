import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stat-card cream-card interactive" [ngClass]="accent">
      <div class="stat-top">
        <span class="stat-label">{{ label }}</span>
        <span class="stat-icon material-icons-round" *ngIf="icon">{{ icon }}</span>
      </div>
      <div class="stat-value number-font">
        {{ prefix }}{{ formattedValue }}
      </div>
      <div class="stat-hint" *ngIf="hint">{{ hint }}</div>
    </div>
  `,
  styles: [`
    .stat-card {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      position: relative;
      overflow: hidden;
    }
    .stat-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--primary);
      opacity: 0.7;
    }
    .stat-card.sage::before { background: var(--accent-sage); }
    .stat-card.sand::before { background: var(--accent-sand); }
    .stat-card.blush::before { background: var(--accent-blush); }
    .stat-card.clay::before { background: var(--accent-clay); }
    .stat-card.mist::before { background: var(--accent-mist); }

    .stat-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .stat-label {
      font-size: var(--text-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
    }
    .stat-icon {
      font-size: 20px;
      color: var(--primary);
      background: var(--surface-alt);
      padding: 6px;
      border-radius: 10px;
    }
    .stat-card.blush .stat-icon { color: var(--accent-blush-text); background: var(--accent-blush-soft); }
    .stat-card.sage .stat-icon { color: var(--accent-sage-text); background: var(--accent-sage-soft); }
    .stat-card.clay .stat-icon { color: var(--accent-clay-text); background: var(--accent-clay-soft); }
    .stat-card.sand .stat-icon { color: var(--accent-sand-text); background: var(--accent-sand-soft); }
    .stat-card.mist .stat-icon { color: var(--accent-mist-text); background: var(--accent-mist-soft); }

    .stat-value {
      font-size: var(--text-xl);
      font-weight: 600;
      color: var(--text);
      line-height: 1.15;
    }
    .stat-hint {
      font-size: var(--text-xs);
      color: var(--text-muted);
    }
  `]
})
export class StatCardComponent implements OnChanges {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value = 0;
  @Input() prefix = '';
  @Input() icon = '';
  @Input() hint = '';
  @Input() accent: 'primary' | 'sage' | 'sand' | 'blush' | 'clay' | 'mist' = 'primary';
  @Input() isCurrency = false;

  displayValue = 0;
  private rafId: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) {
      this.animateTo(Number(this.value) || 0);
    }
  }

  get formattedValue(): string {
    if (this.isCurrency) {
      return this.displayValue.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }
    return Math.round(this.displayValue).toLocaleString('en-IN');
  }

  private animateTo(target: number): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    const reduced = typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      this.displayValue = target;
      return;
    }

    const start = this.displayValue;
    const startTime = performance.now();
    const duration = 550;

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.displayValue = start + (target - start) * eased;
      if (progress < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.displayValue = target;
        this.rafId = null;
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }
}
