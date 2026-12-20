import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiErrorResponse, Product, PurchaseRequisition } from '../../core/models/procurement.models';
import { ProductService, RequisitionService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { dateNotBefore } from '../../core/validators/date-order.validator';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'app-requisition-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeaderComponent, FormFieldComponent],
  template: `
    <app-page-header
      [title]="isEdit ? 'Edit Requisition' : 'New Purchase Requisition'"
      subtitle="Leave request number blank to auto-generate (REQ-YYYY-NNNN)."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Requisitions', link: '/requisitions' }, { label: isEdit ? 'Edit' : 'New' }]">
    </app-page-header>

    <form class="cream-card animate-enter" [formGroup]="form" (ngSubmit)="submit()">
      <div class="form-grid">
        <app-form-field label="Request Number" hint="Optional — auto-generated if empty" [error]="getError('requestNumber')">
          <input type="text" class="input-cream" formControlName="requestNumber" placeholder="Auto-generated" />
        </app-form-field>

        <app-form-field label="Catalog Product (Optional)" hint="Selecting a product auto-fills description and price">
          <select class="select-cream" formControlName="productId" (change)="onProductChange()">
            <option [ngValue]="null">— Custom / Non-catalog Item —</option>
            <option *ngFor="let p of products" [ngValue]="p.productId">
              {{ p.sku }} — {{ p.productName }} (₹{{ p.standardPrice }}/{{ p.unit }})
            </option>
          </select>
        </app-form-field>

        <app-form-field label="Item Description" [required]="true" [error]="getError('itemDescription')" class="form-grid-full">
          <input type="text" class="input-cream" [class.invalid]="!!getError('itemDescription')" formControlName="itemDescription" placeholder="Describe the item and specs" />
        </app-form-field>

        <app-form-field label="Department" [required]="true" [error]="getError('department')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('department')" formControlName="department" placeholder="Fabrication / Maintenance / CNC" />
        </app-form-field>

        <app-form-field label="Requested By" [required]="true" [error]="getError('requestedBy')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('requestedBy')" formControlName="requestedBy" placeholder="Full name" />
        </app-form-field>

        <app-form-field label="Request Date" [required]="true" [error]="getError('requestDate')">
          <input type="date" class="input-cream" [class.invalid]="!!getError('requestDate')" formControlName="requestDate" />
        </app-form-field>

        <app-form-field label="Required Date" [required]="true" [error]="getDateError()">
          <input type="date" class="input-cream" [class.invalid]="!!getDateError()" formControlName="requiredDate" />
        </app-form-field>

        <app-form-field label="Quantity" [required]="true" [error]="getError('quantity')">
          <input type="number" min="1" step="1" class="input-cream" [class.invalid]="!!getError('quantity')" formControlName="quantity" (input)="recalcEstimate()" />
        </app-form-field>

        <app-form-field label="Estimated Price (₹)" [required]="true" [error]="getError('estimatedPrice')">
          <input type="number" min="0" step="0.01" class="input-cream" [class.invalid]="!!getError('estimatedPrice')" formControlName="estimatedPrice" />
        </app-form-field>

        <app-form-field label="Remarks" class="form-grid-full">
          <textarea class="textarea-cream" formControlName="remarks" placeholder="Priority, line reference, or delivery instructions"></textarea>
        </app-form-field>
      </div>

      <div class="form-actions">
        <a routerLink="/requisitions" class="btn-secondary-soft">Cancel</a>
        <button type="submit" class="btn-primary-soft" [disabled]="form.invalid || saving">
          {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Requisition') }}
        </button>
      </div>
    </form>
  `
})
export class RequisitionFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(RequisitionService);
  private readonly productService = inject(ProductService);
  private readonly toast = inject(ToastService);

  products: Product[] = [];
  isEdit = false;
  requisitionId: number | null = null;
  saving = false;
  serverErrors: Record<string, string> = {};

  private readonly today = new Date().toISOString().slice(0, 10);

  form = this.fb.group({
    requestNumber: [''],
    productId: [null as number | null],
    itemDescription: ['', [Validators.required, Validators.maxLength(255)]],
    department: ['', [Validators.required, Validators.maxLength(100)]],
    requestedBy: ['', [Validators.required, Validators.maxLength(120)]],
    requestDate: [this.today, [Validators.required]],
    requiredDate: [this.today, [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]],
    estimatedPrice: [0, [Validators.required, Validators.min(0)]],
    remarks: ['', [Validators.maxLength(500)]]
  }, { validators: dateNotBefore('requestDate', 'requiredDate') });

  ngOnInit(): void {
    this.productService.list({ status: 'ACTIVE', size: 100 }).subscribe({
      next: (res) => { this.products = res.content; }
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.requisitionId = Number(idParam);
      this.service.getById(this.requisitionId).subscribe({
        next: (r) => this.form.patchValue({
          requestNumber: r.requestNumber || '',
          productId: r.productId ?? null,
          itemDescription: r.itemDescription,
          department: r.department,
          requestedBy: r.requestedBy,
          requestDate: r.requestDate,
          requiredDate: r.requiredDate,
          quantity: r.quantity,
          estimatedPrice: r.estimatedPrice,
          remarks: r.remarks || ''
        })
      });
    }
  }

  onProductChange(): void {
    const pid = this.form.get('productId')?.value;
    const p = this.products.find((item) => item.productId === pid);
    if (p) {
      this.form.patchValue({
        itemDescription: p.productName,
        estimatedPrice: Number((p.standardPrice * (this.form.get('quantity')?.value || 1)).toFixed(2))
      });
    }
  }

  recalcEstimate(): void {
    const pid = this.form.get('productId')?.value;
    const p = this.products.find((item) => item.productId === pid);
    if (p) {
      const qty = Number(this.form.get('quantity')?.value || 0);
      if (qty > 0) {
        this.form.patchValue({ estimatedPrice: Number((p.standardPrice * qty).toFixed(2)) });
      }
    }
  }

  getError(field: string): string | null {
    if (this.serverErrors[field]) return this.serverErrors[field];
    const ctrl = this.form.get(field);
    if (!ctrl || !(ctrl.touched || ctrl.dirty) || !ctrl.errors) return null;
    if (ctrl.errors['required']) return 'This field is required';
    if (ctrl.errors['min']) return `Value must be at least ${ctrl.errors['min'].min}`;
    if (ctrl.errors['maxlength']) return `Must not exceed ${ctrl.errors['maxlength'].requiredLength} characters`;
    return 'Invalid value';
  }

  getDateError(): string | null {
    if (this.serverErrors['requiredDate']) return this.serverErrors['requiredDate'];
    if (this.form.errors?.['dateOrder'] && (this.form.get('requiredDate')?.touched || this.form.get('requestDate')?.touched)) {
      return 'Required date cannot be before request date';
    }
    return this.getError('requiredDate');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.serverErrors = {};
    const v = this.form.getRawValue();
    const payload: PurchaseRequisition = {
      requestNumber: v.requestNumber || undefined,
      productId: v.productId,
      itemDescription: v.itemDescription || '',
      department: v.department || '',
      requestedBy: v.requestedBy || '',
      requestDate: v.requestDate || this.today,
      requiredDate: v.requiredDate || this.today,
      quantity: Number(v.quantity),
      estimatedPrice: Number(v.estimatedPrice),
      remarks: v.remarks || undefined,
      status: 'DRAFT'
    };

    const req$ = this.isEdit && this.requisitionId
      ? this.service.update(this.requisitionId, payload)
      : this.service.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.toast.success(`Requisition ${saved.requestNumber} saved.`);
        this.router.navigate(['/requisitions', saved.requisitionId]);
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
