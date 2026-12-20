import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PurchaseRequisition, RequisitionStatus } from '../../core/models/procurement.models';
import { RequisitionService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-requisition-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatDialogModule, PageHeaderComponent, StatusBadgeComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header
      [title]="req?.requestNumber || 'Requisition Detail'"
      [subtitle]="req?.itemDescription || ''"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Requisitions', link: '/requisitions' }, { label: req?.requestNumber || 'Detail' }]">
      <ng-container *ngIf="req">
        <a [routerLink]="['/requisitions', req.requisitionId, 'comparison']" class="btn-secondary-soft" *ngIf="(req.quotationCount || 0) > 0">
          <span class="material-icons-round">compare_arrows</span> Compare Quotes ({{ req.quotationCount }})
        </a>
        <a [routerLink]="['/quotations/new']" [queryParams]="{ requisitionId: req.requisitionId }" class="btn-secondary-soft"
           *ngIf="req.status === 'SUBMITTED' || req.status === 'APPROVED'">
          <span class="material-icons-round">request_quote</span> Add Quote
        </a>
        <a [routerLink]="['/requisitions', req.requisitionId, 'edit']" class="btn-secondary-soft">
          <span class="material-icons-round">edit</span> Edit
        </a>
        <button type="button" class="btn-danger-soft" *ngIf="req.status === 'DRAFT'" (click)="deleteReq()">
          <span class="material-icons-round">delete_outline</span> Delete Draft
        </button>
      </ng-container>
    </app-page-header>

    <div class="cream-card" *ngIf="loading"><app-skeleton-loader [rows]="5"></app-skeleton-loader></div>

    <ng-container *ngIf="!loading && req">
      <div class="cream-card stepper-card animate-enter">
        <div class="stepper">
          <div class="step" *ngFor="let step of mainSteps"
               [class.active]="req.status === step"
               [class.done]="isStepDone(step)">
            <span class="step-dot"></span>
            <span class="step-label">{{ step }}</span>
          </div>
        </div>
        <div class="transition-bar" *ngIf="nextStatuses.length > 0">
          <span class="muted-text bar-label">Available transitions:</span>
          <button type="button"
                  *ngFor="let ns of nextStatuses"
                  [ngClass]="ns === 'APPROVED' ? 'btn-sage-soft' : ns === 'CANCELLED' || ns === 'REJECTED' ? 'btn-danger-soft' : 'btn-primary-soft'"
                  (click)="transitionTo(ns)">
            Mark as {{ ns }}
          </button>
        </div>
      </div>

      <div class="detail-grid animate-enter">
        <div class="cream-card">
          <div class="detail-head">
            <h2>Request Details</h2>
            <app-status-badge [status]="req.status"></app-status-badge>
          </div>
          <dl class="info-list">
            <div><dt>Request Number</dt><dd><strong>{{ req.requestNumber }}</strong></dd></div>
            <div><dt>Department</dt><dd>{{ req.department }}</dd></div>
            <div><dt>Requested By</dt><dd>{{ req.requestedBy }}</dd></div>
            <div><dt>Request Date</dt><dd>{{ req.requestDate }}</dd></div>
            <div><dt>Required Date</dt><dd>{{ req.requiredDate }}</dd></div>
            <div><dt>Quantity</dt><dd class="number-font"><strong>{{ req.quantity }}</strong></dd></div>
            <div><dt>Estimated Price</dt><dd class="number-font"><strong>₹{{ req.estimatedPrice | number:'1.2-2' }}</strong></dd></div>
            <div><dt>Catalog SKU</dt><dd>{{ req.productSku ? req.productSku + ' — ' + req.productName : 'Non-catalog item' }}</dd></div>
            <div class="full"><dt>Remarks</dt><dd>{{ req.remarks || '—' }}</dd></div>
          </dl>
        </div>

        <div class="cream-card">
          <h2>Linked Records</h2>
          <div class="summary-stats">
            <div class="mini-stat">
              <span class="muted-text">Quotations</span>
              <strong class="number-font">{{ req.quotationCount ?? 0 }}</strong>
            </div>
            <div class="mini-stat">
              <span class="muted-text">Purchase Orders</span>
              <strong class="number-font">{{ req.purchaseOrderCount ?? 0 }}</strong>
            </div>
          </div>
          <a *ngIf="req.status === 'APPROVED'"
             [routerLink]="['/purchase-orders/new']"
             [queryParams]="{ requisitionId: req.requisitionId }"
             class="btn-primary-soft full-btn">
            <span class="material-icons-round">receipt_long</span> Create Purchase Order
          </a>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .stepper-card { margin-bottom: var(--space-5); }
    .stepper { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .step { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: var(--radius-pill); background: var(--surface-alt); color: var(--text-muted); font-size: var(--text-xs); font-weight: 600; }
    .step-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--border-strong); }
    .step.done { background: var(--accent-sage-soft); color: var(--accent-sage-text); }
    .step.done .step-dot { background: var(--accent-sage); }
    .step.active { background: var(--primary); color: var(--text-inverse); }
    .step.active .step-dot { background: var(--text-inverse); }
    .transition-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: var(--space-4); padding-top: var(--space-4); border-top: 1px solid var(--border); }
    .bar-label { font-size: var(--text-xs); margin-right: 4px; }
    .detail-grid { display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-5); }
    @media (max-width: 900px) { .detail-grid { grid-template-columns: 1fr; } }
    .detail-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4); }
    .info-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-4); margin: 0; }
    .info-list .full { grid-column: 1 / -1; }
    .info-list dt { font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px; }
    .info-list dd { margin: 0; }
    .summary-stats { display: flex; flex-direction: column; gap: var(--space-3); margin: var(--space-4) 0; }
    .mini-stat { display: flex; justify-content: space-between; align-items: center; padding: 14px; border-radius: var(--radius-input); background: var(--bg); border: 1px solid var(--border); }
    .mini-stat strong { font-size: var(--text-xl); }
    .full-btn { width: 100%; box-sizing: border-box; }
  `]
})
export class RequisitionDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(RequisitionService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  req: PurchaseRequisition | null = null;
  loading = true;
  readonly mainSteps: RequisitionStatus[] = ['DRAFT', 'SUBMITTED', 'APPROVED', 'CLOSED'];

  private readonly transitions: Record<RequisitionStatus, RequisitionStatus[]> = {
    DRAFT: ['SUBMITTED', 'CANCELLED'],
    SUBMITTED: ['APPROVED', 'REJECTED', 'CANCELLED'],
    APPROVED: ['CLOSED', 'CANCELLED'],
    REJECTED: ['CLOSED'],
    CLOSED: [],
    CANCELLED: []
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  private load(id: number): void {
    this.loading = true;
    this.service.getById(id).subscribe({
      next: (r) => { this.req = r; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  get nextStatuses(): RequisitionStatus[] {
    return this.req ? this.transitions[this.req.status] || [] : [];
  }

  isStepDone(step: RequisitionStatus): boolean {
    if (!this.req) return false;
    const order = ['DRAFT', 'SUBMITTED', 'APPROVED', 'CLOSED'];
    return order.indexOf(step) < order.indexOf(this.req.status);
  }

  transitionTo(status: RequisitionStatus): void {
    if (!this.req?.requisitionId) return;
    this.service.updateStatus(this.req.requisitionId, status).subscribe({
      next: (updated) => {
        this.req = updated;
        this.toast.success(`Status updated to ${status}.`);
      }
    });
  }

  deleteReq(): void {
    if (!this.req?.requisitionId) return;
    const r = this.req;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${r.requestNumber}?`,
        message: 'This draft requisition will be permanently deleted.',
        confirmLabel: 'Delete Draft',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !r.requisitionId) return;
      this.service.delete(r.requisitionId).subscribe({
        next: () => {
          this.toast.success(`Requisition ${r.requestNumber} deleted.`);
          this.router.navigate(['/requisitions']);
        }
      });
    });
  }
}
