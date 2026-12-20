import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PurchaseOrder, PurchaseOrderStatus } from '../../core/models/procurement.models';
import { PurchaseOrderService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-po-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatDialogModule, PageHeaderComponent, StatusBadgeComponent, FormFieldComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header
      [title]="po?.poNumber || 'Purchase Order Detail'"
      [subtitle]="po ? po.supplierName + ' • ' + po.requisitionItem : ''"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Purchase Orders', link: '/purchase-orders' }, { label: po?.poNumber || 'Detail' }]">
      <button type="button" class="btn-danger-soft" *ngIf="po?.status === 'DRAFT'" (click)="deletePo()">
        <span class="material-icons-round">delete_outline</span> Delete Draft
      </button>
    </app-page-header>

    <div class="cream-card" *ngIf="loading"><app-skeleton-loader [rows]="5"></app-skeleton-loader></div>

    <ng-container *ngIf="!loading && po">
      <div class="cream-card stepper-card animate-enter">
        <div class="stepper">
          <div class="step" *ngFor="let step of mainSteps"
               [class.active]="po.status === step"
               [class.done]="isStepDone(step)">
            <span class="step-dot"></span>
            <span class="step-label">{{ step.replace('_', ' ') }}</span>
          </div>
        </div>
        <div class="transition-bar" *ngIf="nextStatuses.length > 0">
          <span class="muted-text bar-label">Available transitions:</span>
          <button type="button"
                  *ngFor="let ns of nextStatuses"
                  [ngClass]="ns === 'RECEIVED' ? 'btn-sage-soft' : ns === 'CANCELLED' ? 'btn-danger-soft' : 'btn-primary-soft'"
                  (click)="transitionTo(ns)">
            Mark as {{ ns.replace('_', ' ') }}
          </button>
        </div>
      </div>

      <div class="detail-grid animate-enter">
        <div class="cream-card">
          <div class="detail-head">
            <h2>Order Summary</h2>
            <div class="badges">
              <app-status-badge status="DELAYED" customLabel="OVERDUE" *ngIf="po.overdue"></app-status-badge>
              <app-status-badge [status]="po.status"></app-status-badge>
            </div>
          </div>
          <dl class="info-list">
            <div><dt>PO Number</dt><dd><strong>{{ po.poNumber }}</strong></dd></div>
            <div><dt>Total Amount</dt><dd class="number-font"><strong>₹{{ po.totalAmount | number:'1.2-2' }}</strong></dd></div>
            <div><dt>Supplier</dt><dd><a [routerLink]="['/suppliers', po.supplierId]" class="code-link">{{ po.supplierName }}</a></dd></div>
            <div><dt>Requisition</dt><dd><a [routerLink]="['/requisitions', po.requisitionId]" class="code-link">{{ po.requestNumber }}</a></dd></div>
            <div><dt>Order Date</dt><dd>{{ po.orderDate }}</dd></div>
            <div><dt>Expected Delivery</dt><dd [class.late-text]="po.overdue"><strong>{{ po.expectedDeliveryDate }}</strong></dd></div>
          </dl>
        </div>

        <div class="cream-card">
          <h2>Update Delivery Schedule</h2>
          <p class="muted-text" style="font-size:13px; margin: 6px 0 16px;">
            Expected delivery date cannot be before order date ({{ po.orderDate }}).
          </p>
          <app-form-field label="Expected Delivery Date">
            <input type="date" class="input-cream" [(ngModel)]="editableDeliveryDate" [min]="po.orderDate" />
          </app-form-field>
          <button type="button" class="btn-primary-soft full-btn" style="margin-top:16px" (click)="saveDeliveryDate()" [disabled]="savingDate">
            {{ savingDate ? 'Updating...' : 'Save Delivery Date' }}
          </button>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .stepper-card { margin-bottom: var(--space-5); }
    .stepper { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .step { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: var(--radius-pill); background: var(--surface-alt); color: var(--text-muted); font-size: var(--text-xs); font-weight: 600; }
    .step-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--border-strong); }
    .step.done { background: var(--accent-sage-soft); color: var(--accent-sage-text); }
    .step.done .step-dot { background: var(--accent-sage); }
    .step.active { background: var(--primary); color: var(--text-inverse); }
    .step.active .step-dot { background: var(--text-inverse); }
    .transition-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: var(--space-4); padding-top: var(--space-4); border-top: 1px solid var(--border); }
    .bar-label { font-size: var(--text-xs); }
    .detail-grid { display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-5); }
    @media (max-width: 900px) { .detail-grid { grid-template-columns: 1fr; } }
    .detail-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4); gap: 8px; }
    .badges { display: flex; gap: 6px; }
    .info-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-4); margin: 0; }
    .info-list dt { font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px; }
    .info-list dd { margin: 0; }
    .code-link { font-weight: 600; color: var(--primary-hover); }
    .late-text { color: var(--accent-blush-text); }
    .full-btn { width: 100%; box-sizing: border-box; }
  `]
})
export class PoDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(PurchaseOrderService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  po: PurchaseOrder | null = null;
  editableDeliveryDate = '';
  loading = true;
  savingDate = false;

  readonly mainSteps: PurchaseOrderStatus[] = ['DRAFT', 'ISSUED', 'PARTIALLY_RECEIVED', 'RECEIVED'];

  private readonly transitions: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
    DRAFT: ['ISSUED', 'CANCELLED'],
    ISSUED: ['PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED'],
    PARTIALLY_RECEIVED: ['RECEIVED'],
    RECEIVED: [],
    CANCELLED: []
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.getById(id).subscribe({
      next: (data) => {
        this.po = data;
        this.editableDeliveryDate = data.expectedDeliveryDate;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  get nextStatuses(): PurchaseOrderStatus[] {
    return this.po ? this.transitions[this.po.status] || [] : [];
  }

  isStepDone(step: PurchaseOrderStatus): boolean {
    if (!this.po) return false;
    return this.mainSteps.indexOf(step) < this.mainSteps.indexOf(this.po.status);
  }

  transitionTo(status: PurchaseOrderStatus): void {
    if (!this.po?.purchaseOrderId) return;
    this.service.updateStatus(this.po.purchaseOrderId, status).subscribe({
      next: (updated) => {
        this.po = updated;
        this.toast.success(`PO status updated to ${status.replace('_', ' ')}.`);
      }
    });
  }

  saveDeliveryDate(): void {
    if (!this.po?.purchaseOrderId) return;
    this.savingDate = true;
    const payload: PurchaseOrder = {
      ...this.po,
      expectedDeliveryDate: this.editableDeliveryDate
    };
    this.service.update(this.po.purchaseOrderId, payload).subscribe({
      next: (updated) => {
        this.po = updated;
        this.editableDeliveryDate = updated.expectedDeliveryDate;
        this.savingDate = false;
        this.toast.success('Expected delivery date updated.');
      },
      error: () => { this.savingDate = false; }
    });
  }

  deletePo(): void {
    if (!this.po?.purchaseOrderId) return;
    const po = this.po;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${po.poNumber}?`,
        message: 'This draft purchase order will be permanently deleted.',
        confirmLabel: 'Delete Draft',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !po.purchaseOrderId) return;
      this.service.delete(po.purchaseOrderId).subscribe({
        next: () => {
          this.toast.success(`Purchase Order ${po.poNumber} deleted.`);
          this.router.navigate(['/purchase-orders']);
        }
      });
    });
  }
}
