import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiErrorResponse, DeliverySite, PurchaseOrder, PurchaseRequisition, Supplier } from '../../core/models/procurement.models';
import { DeliveryMapService, PurchaseOrderService, RequisitionService, SupplierService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { dateNotBefore } from '../../core/validators/date-order.validator';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'app-po-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeaderComponent, FormFieldComponent],
  template: `
    <app-page-header
      title="Create Purchase Order"
      subtitle="Requires an APPROVED requisition and an ACTIVE supplier. Amount defaults from accepted quotation when blank."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Purchase Orders', link: '/purchase-orders' }, { label: 'New' }]">
    </app-page-header>

    <form class="cream-card animate-enter" [formGroup]="form" (ngSubmit)="submit()">
      <div class="form-grid">
        <app-form-field label="PO Number" hint="Optional — auto-generated (PO-YYYY-NNNN)">
          <input type="text" class="input-cream" formControlName="poNumber" placeholder="Auto-generated" />
        </app-form-field>

        <app-form-field label="Total Amount (₹)" hint="Leave empty to default to accepted quote" [error]="getError('totalAmount')">
          <input type="number" step="0.01" min="0.01" class="input-cream" [class.invalid]="!!getError('totalAmount')" formControlName="totalAmount" />
        </app-form-field>

        <app-form-field label="Approved Requisition" [required]="true" [error]="getError('requisitionId')">
          <select class="select-cream" formControlName="requisitionId">
            <option [ngValue]="null">Select approved requisition...</option>
            <option *ngFor="let r of requisitions" [ngValue]="r.requisitionId">
              {{ r.requestNumber }} — {{ r.itemDescription }}
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Active Supplier" [required]="true" [error]="getError('supplierId')">
          <select class="select-cream" formControlName="supplierId">
            <option [ngValue]="null">Select active supplier...</option>
            <option *ngFor="let s of suppliers" [ngValue]="s.supplierId">
              {{ s.supplierCode }} — {{ s.companyName }}
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Delivery Site (Receiving Plant)" [required]="true" [error]="getError('deliverySiteId')" class="form-grid-full">
          <select class="select-cream" formControlName="deliverySiteId">
            <option [ngValue]="null">Select receiving plant...</option>
            <option *ngFor="let ds of deliverySites" [ngValue]="ds.deliverySiteId">
              {{ ds.name }} — {{ ds.city }}, {{ ds.state }}
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Order Date" [required]="true" [error]="getError('orderDate')">
          <input type="date" class="input-cream" formControlName="orderDate" />
        </app-form-field>

        <app-form-field label="Expected Delivery Date" [required]="true" [error]="getDateError()">
          <input type="date" class="input-cream" [class.invalid]="!!getDateError()" formControlName="expectedDeliveryDate" />
        </app-form-field>
      </div>

      <div class="form-actions">
        <a routerLink="/purchase-orders" class="btn-secondary-soft">Cancel</a>
        <button type="submit" class="btn-primary-soft" [disabled]="form.invalid || saving">
          {{ saving ? 'Creating...' : 'Create Purchase Order' }}
        </button>
      </div>
    </form>
  `
})
export class PoFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(PurchaseOrderService);
  private readonly supplierService = inject(SupplierService);
  private readonly requisitionService = inject(RequisitionService);
  private readonly deliveryMapService = inject(DeliveryMapService);
  private readonly toast = inject(ToastService);

  suppliers: Supplier[] = [];
  requisitions: PurchaseRequisition[] = [];
  deliverySites: DeliverySite[] = [];
  saving = false;
  serverErrors: Record<string, string> = {};

  private readonly today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    poNumber: [''],
    requisitionId: [null as number | null, [Validators.required]],
    supplierId: [null as number | null, [Validators.required]],
    deliverySiteId: [null as number | null, [Validators.required]],
    orderDate: [this.today, [Validators.required]],
    expectedDeliveryDate: [this.today, [Validators.required]],
    totalAmount: [null as number | null, [Validators.min(0.01)]]
  }, { validators: dateNotBefore('orderDate', 'expectedDeliveryDate') });

  ngOnInit(): void {
    this.supplierService.list({ status: 'ACTIVE', size: 100 }).subscribe({
      next: (res) => { this.suppliers = res.content; }
    });
    this.requisitionService.list({ status: 'APPROVED', size: 100 }).subscribe({
      next: (res) => { this.requisitions = res.content; }
    });
    this.deliveryMapService.listSites().subscribe({
      next: (sites) => { this.deliverySites = sites; }
    });

    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('requisitionId')) this.form.patchValue({ requisitionId: Number(qp.get('requisitionId')) });
    if (qp.get('supplierId')) this.form.patchValue({ supplierId: Number(qp.get('supplierId')) });
    if (qp.get('totalAmount')) this.form.patchValue({ totalAmount: Number(qp.get('totalAmount')) });
  }

  getError(field: string): string | null {
    if (this.serverErrors[field]) return this.serverErrors[field];
    const ctrl = this.form.get(field);
    if (!ctrl || !(ctrl.touched || ctrl.dirty) || !ctrl.errors) return null;
    if (ctrl.errors['required']) return 'This field is required';
    if (ctrl.errors['min']) return `Value must be at least ${ctrl.errors['min'].min}`;
    return 'Invalid value';
  }

  getDateError(): string | null {
    if (this.serverErrors['expectedDeliveryDate']) return this.serverErrors['expectedDeliveryDate'];
    if (this.form.errors?.['dateOrder'] && (this.form.get('expectedDeliveryDate')?.touched || this.form.get('orderDate')?.touched)) {
      return 'Expected delivery date cannot be before order date';
    }
    return this.getError('expectedDeliveryDate');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.serverErrors = {};
    const v = this.form.getRawValue();
    const payload: PurchaseOrder = {
      poNumber: v.poNumber || undefined,
      supplierId: Number(v.supplierId),
      requisitionId: Number(v.requisitionId),
      deliverySiteId: Number(v.deliverySiteId),
      orderDate: v.orderDate || this.today,
      expectedDeliveryDate: v.expectedDeliveryDate || this.today,
      totalAmount: v.totalAmount ? Number(v.totalAmount) : null,
      status: 'DRAFT'
    };

    this.service.create(payload).subscribe({
      next: (saved) => {
        this.toast.success(`Purchase Order ${saved.poNumber} created.`);
        this.router.navigate(['/purchase-orders', saved.purchaseOrderId]);
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        const body = err.error as Partial<ApiErrorResponse> | null;
        if (body?.fieldErrors) {
          for (const fe of body.fieldErrors) this.serverErrors[fe.field] = fe.message;
        }
      }
    });
  }
}
