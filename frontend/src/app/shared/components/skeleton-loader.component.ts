import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="skeleton-wrap">
      <div class="skeleton-row skeleton-shimmer"
           *ngFor="let r of rowArray"
           [style.height.px]="height"></div>
    </div>
  `,
  styles: [`
    .skeleton-wrap {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }
    .skeleton-row {
      width: 100%;
    }
  `]
})
export class SkeletonLoaderComponent {
  @Input() rows = 5;
  @Input() height = 38;

  get rowArray(): number[] {
    return Array.from({ length: this.rows }, (_, i) => i);
  }
}
