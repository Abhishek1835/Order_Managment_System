import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiErrorResponse, PurchaseRequisition, Quotation, QuotationStatus, Supplier } from '../../core/models/procurement.models';
import { QuotationService, RequisitionService, SupplierService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { dateNotBefore } from '../../core/validators/date-order.validator';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'app-quotation-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeaderComponent, FormFieldComponent],
  template: `
    <app-page-header
      [title]="isEdit ? 'Edit Quotation' : 'Record Supplier Quotation'"
      subtitle="Only ACTIVE suppliers and SUBMITTED/APPROVED requisitions are eligible for new quotations."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Quotations', link: '/quotations' }, { label: isEdit ? 'Edit' : 'New' }]">
    </app-page-header>

    <form class="cream-card animate-enter" [formGroup]="form" (ngSubmit)="submit()">
      <div class="form-grid">
        <app-form-field label="Quotation Number" hint="Optional — auto-generated if empty">
          <input type="text" class="input-cream" formControlName="quotationNumber" placeholder="Auto-generated" />
        </app-form-field>

        <app-form-field label="Status" [required]="true">
          <select class="select-cream" formControlName="status">
            <option value="RECEIVED">RECEIVED</option>
            <option value="UNDER_REVIEW">UNDER_REVIEW</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </app-form-field>

        <app-form-field label="Requisition" [required]="true" [error]="getError('requisitionId')">
          <select class="select-cream" formControlName="requisitionId">
            <option [ngValue]="null">Select a requisition...</option>
            <option *ngFor="let r of requisitions" [ngValue]="r.requisitionId">
              {{ r.requestNumber }} — {{ r.itemDescription }} ({{ r.status }})
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Supplier (Active)" [required]="true" [error]="getError('supplierId')">
          <select class="select-cream" formControlName="supplierId">
            <option [ngValue]="null">Select a supplier...</option>
            <option *ngFor="let s of suppliers" [ngValue]="s.supplierId">
              {{ s.supplierCode }} — {{ s.companyName }}
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Quotation Date" [required]="true" [error]="getError('quotationDate')">
          <input type="date" class="input-cream" formControlName="quotationDate" />
        </app-form-field>

        <app-form-field label="Validity Date" [required]="true" [error]="getDateError()">
          <input type="date" class="input-cream" [class.invalid]="!!getDateError()" formControlName="validityDate" />
        </app-form-field>

        <app-form-field label="Quoted Amount (₹)" [required]="true" [error]="getError('quotedAmount')">
          <input type="number" step="0.01" min="0.01" class="input-cream" [class.invalid]="!!getError('quotedAmount')" formControlName="quotedAmount" />
        </app-form-field>

        <app-form-field label="Delivery Days" [required]="true" [error]="getError('deliveryDays')">
          <input type="number" step="1" min="0" class="input-cream" [class.invalid]="!!getError('deliveryDays')" formControlName="deliveryDays" />
        </app-form-field>
      </div>

      <div class="form-actions">
        <a routerLink="/quotations" class="btn-secondary-soft">Cancel</a>
        <button type="submit" class="btn-primary-soft" [disabled]="form.invalid || saving">
          {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Save Quotation') }}
        </button>
      </div>
    </form>
  `
})
export class QuotationFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(QuotationService);
  private readonly supplierService = inject(SupplierService);
  private readonly requisitionService = inject(RequisitionService);
  private readonly toast = inject(ToastService);

  suppliers: Supplier[] = [];
  requisitions: PurchaseRequisition[] = [];
  isEdit = false;
  quotationId: number | null = null;
  saving = false;
  serverErrors: Record<string, string> = {};

  private readonly today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    quotationNumber: [''],
    status: ['RECEIVED' as QuotationStatus, [Validators.required]],
    requisitionId: [null as number | null, [Validators.required]],
    supplierId: [null as number | null, [Validators.required]],
    quotationDate: [this.today, [Validators.required]],
    validityDate: [this.today, [Validators.required]],
    quotedAmount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    deliveryDays: [7, [Validators.required, Validators.min(0)]]
  }, { validators: dateNotBefore('quotationDate', 'validityDate') });

  ngOnInit(): void {
    this.supplierService.list({ status: 'ACTIVE', size: 100 }).subscribe({
      next: (res) => { this.suppliers = res.content; }
    });
    this.requisitionService.list({ size: 100 }).subscribe({
      next: (res) => {
        this.requisitions = res.content.filter((r) => r.status === 'SUBMITTED' || r.status === 'APPROVED');
      }
    });

    const preReqId = this.route.snapshot.queryParamMap.get('requisitionId');
    if (preReqId) {
      this.form.patchValue({ requisitionId: Number(preReqId) });
    }

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.quotationId = Number(idParam);
      this.service.getById(this.quotationId).subscribe({
        next: (q) => this.form.patchValue({
          quotationNumber: q.quotationNumber || '',
          status: q.status,
          requisitionId: q.requisitionId,
          supplierId: q.supplierId,
          quotationDate: q.quotationDate,
          validityDate: q.validityDate,
          quotedAmount: q.quotedAmount,
          deliveryDays: q.deliveryDays
        })
      });
    }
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
    if (this.serverErrors['validityDate']) return this.serverErrors['validityDate'];
    if (this.form.errors?.['dateOrder'] && (this.form.get('validityDate')?.touched || this.form.get('quotationDate')?.touched)) {
      return 'Validity date cannot be before quotation date';
    }
    return this.getError('validityDate');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.serverErrors = {};
    const v = this.form.getRawValue();
    const payload: Quotation = {
      quotationNumber: v.quotationNumber || undefined,
      supplierId: Number(v.supplierId),
      requisitionId: Number(v.requisitionId),
      quotationDate: v.quotationDate || this.today,
      validityDate: v.validityDate || this.today,
      quotedAmount: Number(v.quotedAmount),
      deliveryDays: Number(v.deliveryDays),
      status: v.status || 'RECEIVED'
    };

    const req$ = this.isEdit && this.quotationId
      ? this.service.update(this.quotationId, payload)
      : this.service.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.toast.success(`Quotation ${saved.quotationNumber} saved.`);
        this.router.navigate(['/requisitions', saved.requisitionId, 'comparison']);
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
