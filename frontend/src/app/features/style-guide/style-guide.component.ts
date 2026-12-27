import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-style-guide',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    FormFieldComponent,
    SkeletonLoaderComponent
  ],
  template: `
    <app-page-header
      title="Design System"
      subtitle="Warm cream & soft pastel palette tokens, typography, badges, controls, and motion previews."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Design System' }]">
    </app-page-header>

    <div class="sg-grid">
      <div class="cream-card">
        <h2>Color Tokens</h2>
        <div class="swatch-grid">
          <div class="swatch" *ngFor="let s of swatches">
            <div class="swatch-chip" [style.background]="s.hex"></div>
            <strong>{{ s.name }}</strong>
            <span class="muted-text">{{ s.hex }}</span>
          </div>
        </div>
      </div>

      <div class="cream-card">
        <h2>Buttons & Feedback</h2>
        <div class="row-wrap">
          <button type="button" class="btn-primary-soft" (click)="toast.success('Record saved successfully.')">Primary Button</button>
          <button type="button" class="btn-secondary-soft" (click)="toast.info('Showing cream informational toast.')">Secondary</button>
          <button type="button" class="btn-sage-soft" (click)="toast.success('Quotation accepted.', 'Accepted')">Approve / Accept</button>
          <button type="button" class="btn-danger-soft" (click)="openDialog()">Open Dialog</button>
        </div>
      </div>

      <div class="cream-card">
        <h2>Status Badges</h2>
        <div class="row-wrap">
          <app-status-badge status="ACTIVE"></app-status-badge>
          <app-status-badge status="INACTIVE"></app-status-badge>
          <app-status-badge status="DRAFT"></app-status-badge>
          <app-status-badge status="SUBMITTED"></app-status-badge>
          <app-status-badge status="UNDER_REVIEW"></app-status-badge>
          <app-status-badge status="APPROVED"></app-status-badge>
          <app-status-badge status="ACCEPTED"></app-status-badge>
          <app-status-badge status="ISSUED"></app-status-badge>
          <app-status-badge status="PARTIALLY_RECEIVED"></app-status-badge>
          <app-status-badge status="RECEIVED"></app-status-badge>
          <app-status-badge status="CLOSED"></app-status-badge>
          <app-status-badge status="REJECTED"></app-status-badge>
          <app-status-badge status="CANCELLED"></app-status-badge>
          <app-status-badge status="DELAYED"></app-status-badge>
          <app-status-badge status="EXPIRED"></app-status-badge>
        </div>
      </div>

      <div class="cream-card">
        <h2>Inputs & Validation</h2>
        <div class="form-grid">
          <app-form-field label="Supplier Code" [required]="true" hint="Unique code e.g. SUP-009">
            <input type="text" class="input-cream" placeholder="SUP-009" />
          </app-form-field>
          <app-form-field label="Status">
            <select class="select-cream">
              <option>ACTIVE</option>
              <option>INACTIVE</option>
            </select>
          </app-form-field>
          <app-form-field label="Expected Delivery" error="Expected delivery date cannot be before order date">
            <input type="date" class="input-cream invalid" />
          </app-form-field>
          <app-form-field label="Remarks">
            <input type="text" class="input-cream" placeholder="Optional notes" />
          </app-form-field>
        </div>
      </div>

      <div class="cream-card">
        <h2>Cream Skeleton Loader</h2>
        <app-skeleton-loader [rows]="4" [height]="36"></app-skeleton-loader>
      </div>
    </div>
  `,
  styles: [`
    .sg-grid {
      display: grid;
      gap: var(--space-5);
    }
    h2 {
      font-size: var(--text-lg);
      margin-bottom: var(--space-4);
    }
    .swatch-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: var(--space-3);
    }
    .swatch {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: var(--text-xs);
    }
    .swatch-chip {
      height: 52px;
      border-radius: var(--radius-input);
      border: 1px solid var(--border);
    }
    .row-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
  `]
})
export class StyleGuideComponent {
  readonly toast = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  readonly swatches = [
    { name: 'Background', hex: '#0E1613' },
    { name: 'Surface', hex: '#14201C' },
    { name: 'Surface Alt', hex: '#101A16' },
    { name: 'Surface Hover', hex: '#1B2B25' },
    { name: 'Text', hex: '#F4F1EA' },
    { name: 'Primary (Amber)', hex: '#F5A55C' },
    { name: 'Mint (Success)', hex: '#7FE0B8' },
    { name: 'Sand (Draft)', hex: '#F5C77E' },
    { name: 'Coral (Alert)', hex: '#F08A7E' },
    { name: 'Muted Text', hex: '#A4B0A9' },
    { name: 'Mist (Info)', hex: '#8CB3B0' }
  ];

  openDialog(): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Confirm Deletion',
        message: 'Only draft records can be deleted. This action cannot be undone.',
        confirmLabel: 'Delete Record',
        tone: 'danger'
      }
    });
  }
}
