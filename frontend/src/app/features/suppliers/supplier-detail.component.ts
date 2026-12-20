import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Supplier } from '../../core/models/procurement.models';
import { SupplierService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-supplier-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatDialogModule, PageHeaderComponent, StatusBadgeComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header
      [title]="supplier?.companyName || 'Supplier Detail'"
      [subtitle]="supplier ? supplier.supplierCode + ' • ' + supplier.city : ''"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Suppliers', link: '/suppliers' }, { label: supplier?.supplierCode || 'Detail' }]">
      <ng-container *ngIf="supplier">
        <a [routerLink]="['/suppliers', supplier.supplierId, 'edit']" class="btn-secondary-soft">
          <span class="material-icons-round">edit</span> Edit
        </a>
        <button type="button" class="btn-secondary-soft" (click)="toggleStatus()">
          {{ supplier.status === 'ACTIVE' ? 'Deactivate' : 'Activate' }}
        </button>
        <button type="button" class="btn-danger-soft" (click)="deleteSupplier()">
          <span class="material-icons-round">delete_outline</span> Delete
        </button>
      </ng-container>
    </app-page-header>

    <div class="cream-card" *ngIf="loading"><app-skeleton-loader [rows]="4"></app-skeleton-loader></div>

    <div class="detail-grid animate-enter" *ngIf="!loading && supplier">
      <div class="cream-card">
        <div class="detail-head">
          <h2>Supplier Information</h2>
          <app-status-badge [status]="supplier.status"></app-status-badge>
        </div>
        <dl class="info-list">
          <div><dt>Code</dt><dd><strong>{{ supplier.supplierCode }}</strong></dd></div>
          <div><dt>Contact Person</dt><dd>{{ supplier.contactPerson }}</dd></div>
          <div><dt>Email</dt><dd>{{ supplier.email }}</dd></div>
          <div><dt>Phone</dt><dd>{{ supplier.phone }}</dd></div>
          <div><dt>City</dt><dd>{{ supplier.city }}</dd></div>
          <div><dt>Address</dt><dd>{{ supplier.address }}</dd></div>
        </dl>
      </div>

      <div class="cream-card">
        <h2>Activity Summary</h2>
        <div class="summary-stats">
          <div class="mini-stat">
            <span class="muted-text">Quotations Submitted</span>
            <strong class="number-font">{{ supplier.quotationCount ?? 0 }}</strong>
          </div>
          <div class="mini-stat">
            <span class="muted-text">Purchase Orders</span>
            <strong class="number-font">{{ supplier.purchaseOrderCount ?? 0 }}</strong>
          </div>
        </div>
        <p class="muted-text note" *ngIf="(supplier.quotationCount || 0) > 0 || (supplier.purchaseOrderCount || 0) > 0">
          This supplier is referenced by existing records and cannot be deleted. Deactivate it instead to prevent new quotes or orders.
        </p>
      </div>
    </div>
  `,
  styles: [`
    .detail-grid { display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-5); }
    @media (max-width: 900px) { .detail-grid { grid-template-columns: 1fr; } }
    .detail-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4); }
    .info-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-4); margin: 0; }
    .info-list dt { font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px; }
    .info-list dd { margin: 0; color: var(--text); }
    .summary-stats { display: flex; flex-direction: column; gap: var(--space-3); margin-top: var(--space-4); }
    .mini-stat { display: flex; justify-content: space-between; align-items: center; padding: 14px; border-radius: var(--radius-input); background: var(--bg); border: 1px solid var(--border); }
    .mini-stat strong { font-size: var(--text-xl); }
    .note { font-size: var(--text-xs); margin-top: var(--space-4); line-height: 1.5; }
  `]
})
export class SupplierDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(SupplierService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  supplier: Supplier | null = null;
  loading = true;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.getById(id).subscribe({
      next: (s) => { this.supplier = s; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  toggleStatus(): void {
    if (!this.supplier?.supplierId) return;
    const nextStatus = this.supplier.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.service.update(this.supplier.supplierId, { ...this.supplier, status: nextStatus }).subscribe({
      next: (updated) => {
        this.supplier = updated;
        this.toast.success(`Supplier marked as ${nextStatus}.`);
      }
    });
  }

  deleteSupplier(): void {
    if (!this.supplier?.supplierId) return;
    const s = this.supplier;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${s.supplierCode}?`,
        message: `Are you sure you want to delete "${s.companyName}"?`,
        confirmLabel: 'Delete',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !s.supplierId) return;
      this.service.delete(s.supplierId).subscribe({
        next: () => {
          this.toast.success(`Supplier ${s.supplierCode} deleted.`);
          this.router.navigate(['/suppliers']);
        }
      });
    });
  }
}
