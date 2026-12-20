import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiErrorResponse, Supplier } from '../../core/models/procurement.models';
import { SupplierService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'app-supplier-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeaderComponent, FormFieldComponent],
  template: `
    <app-page-header
      [title]="isEdit ? 'Edit Supplier' : 'Add Supplier'"
      [subtitle]="isEdit ? 'Update supplier master data and active status.' : 'Register a new supplier for requisitions and purchase orders.'"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Suppliers', link: '/suppliers' }, { label: isEdit ? 'Edit' : 'New' }]">
    </app-page-header>

    <form class="cream-card animate-enter" [formGroup]="form" (ngSubmit)="submit()">
      <div class="form-grid">
        <app-form-field label="Supplier Code" [required]="true" [error]="getError('supplierCode')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('supplierCode')" formControlName="supplierCode" placeholder="SUP-009" />
        </app-form-field>

        <app-form-field label="Status" [required]="true">
          <select class="select-cream" formControlName="status">
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </app-form-field>

        <app-form-field label="Company Name" [required]="true" [error]="getError('companyName')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('companyName')" formControlName="companyName" placeholder="Bharat Industrial Supplies" />
        </app-form-field>

        <app-form-field label="Contact Person" [required]="true" [error]="getError('contactPerson')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('contactPerson')" formControlName="contactPerson" placeholder="Full name" />
        </app-form-field>

        <app-form-field label="Email" [required]="true" [error]="getError('email')">
          <input type="email" class="input-cream" [class.invalid]="!!getError('email')" formControlName="email" placeholder="contact@company.com" />
        </app-form-field>

        <app-form-field label="Phone" [required]="true" [error]="getError('phone')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('phone')" formControlName="phone" placeholder="+91-9820011223" />
        </app-form-field>

        <app-form-field label="City" [required]="true" [error]="getError('city')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('city')" formControlName="city" placeholder="Pune" />
        </app-form-field>

        <app-form-field label="Address" [required]="true" [error]="getError('address')" class="form-grid-full">
          <textarea class="textarea-cream" [class.invalid]="!!getError('address')" formControlName="address" placeholder="Street, industrial estate, zone"></textarea>
        </app-form-field>
      </div>

      <div class="form-actions">
        <a routerLink="/suppliers" class="btn-secondary-soft">Cancel</a>
        <button type="submit" class="btn-primary-soft" [disabled]="form.invalid || saving">
          {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Supplier') }}
        </button>
      </div>
    </form>
  `
})
export class SupplierFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(SupplierService);
  private readonly toast = inject(ToastService);

  isEdit = false;
  supplierId: number | null = null;
  saving = false;
  serverErrors: Record<string, string> = {};

  form = this.fb.nonNullable.group({
    supplierCode: ['', [Validators.required, Validators.maxLength(50)]],
    companyName: ['', [Validators.required, Validators.maxLength(150)]],
    contactPerson: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9()\-\s]{7,25}$/)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    address: ['', [Validators.required, Validators.maxLength(255)]],
    status: ['ACTIVE' as 'ACTIVE' | 'INACTIVE', [Validators.required]]
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.supplierId = Number(idParam);
      this.service.getById(this.supplierId).subscribe({
        next: (s) => this.form.patchValue(s)
      });
    }
  }

  getError(field: string): string | null {
    if (this.serverErrors[field]) return this.serverErrors[field];
    const ctrl = this.form.get(field);
    if (!ctrl || !(ctrl.touched || ctrl.dirty) || !ctrl.errors) return null;
    if (ctrl.errors['required']) return 'This field is required';
    if (ctrl.errors['email']) return 'Enter a valid email address';
    if (ctrl.errors['pattern']) return 'Enter a valid phone number (7–25 chars)';
    if (ctrl.errors['maxlength']) return `Must not exceed ${ctrl.errors['maxlength'].requiredLength} characters`;
    return 'Invalid value';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.serverErrors = {};
    const payload = this.form.getRawValue() as Supplier;

    const req$ = this.isEdit && this.supplierId
      ? this.service.update(this.supplierId, payload)
      : this.service.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.toast.success(`Supplier ${saved.supplierCode} saved.`);
        this.router.navigate(['/suppliers', saved.supplierId]);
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
