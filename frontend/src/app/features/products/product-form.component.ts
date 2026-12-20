import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiErrorResponse, Product } from '../../core/models/procurement.models';
import { ProductService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeaderComponent, FormFieldComponent],
  template: `
    <app-page-header
      [title]="isEdit ? 'Edit Product' : 'Add Product'"
      [subtitle]="isEdit ? 'Update product specifications and pricing.' : 'Add a new item to the manufacturing catalog.'"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Products', link: '/products' }, { label: isEdit ? 'Edit' : 'New' }]">
    </app-page-header>

    <form class="cream-card animate-enter" [formGroup]="form" (ngSubmit)="submit()">
      <div class="form-grid">
        <app-form-field label="SKU" [required]="true" [error]="getError('sku')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('sku')" formControlName="sku" placeholder="PRD-STL-010" />
        </app-form-field>

        <app-form-field label="Product Name" [required]="true" [error]="getError('productName')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('productName')" formControlName="productName" placeholder="Mild Steel Plate 12mm" />
        </app-form-field>

        <app-form-field label="Unit" [required]="true" [error]="getError('unit')">
          <input type="text" class="input-cream" [class.invalid]="!!getError('unit')" formControlName="unit" placeholder="pcs / sheet / box / meter / drum" />
        </app-form-field>

        <app-form-field label="Standard Price (₹)" [required]="true" [error]="getError('standardPrice')">
          <input type="number" step="0.01" min="0" class="input-cream" [class.invalid]="!!getError('standardPrice')" formControlName="standardPrice" />
        </app-form-field>

        <app-form-field label="Catalog Status" [required]="true">
          <select class="select-cream" formControlName="active">
            <option [ngValue]="true">Active</option>
            <option [ngValue]="false">Inactive</option>
          </select>
        </app-form-field>

        <app-form-field label="Description" [error]="getError('description')" class="form-grid-full">
          <textarea class="textarea-cream" formControlName="description" placeholder="Grade, dimensions, or technical notes"></textarea>
        </app-form-field>
      </div>

      <div class="form-actions">
        <a routerLink="/products" class="btn-secondary-soft">Cancel</a>
        <button type="submit" class="btn-primary-soft" [disabled]="form.invalid || saving">
          {{ saving ? 'Saving...' : (isEdit ? 'Save Changes' : 'Create Product') }}
        </button>
      </div>
    </form>
  `
})
export class ProductFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(ProductService);
  private readonly toast = inject(ToastService);

  isEdit = false;
  productId: number | null = null;
  saving = false;
  serverErrors: Record<string, string> = {};

  form = this.fb.nonNullable.group({
    sku: ['', [Validators.required, Validators.maxLength(50)]],
    productName: ['', [Validators.required, Validators.maxLength(150)]],
    unit: ['', [Validators.required, Validators.maxLength(40)]],
    standardPrice: [0, [Validators.required, Validators.min(0)]],
    active: [true],
    description: ['', [Validators.maxLength(500)]]
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.productId = Number(idParam);
      this.service.getById(this.productId).subscribe({
        next: (p) => this.form.patchValue({
          sku: p.sku,
          productName: p.productName,
          unit: p.unit,
          standardPrice: p.standardPrice,
          active: p.active,
          description: p.description || ''
        })
      });
    }
  }

  getError(field: string): string | null {
    if (this.serverErrors[field]) return this.serverErrors[field];
    const ctrl = this.form.get(field);
    if (!ctrl || !(ctrl.touched || ctrl.dirty) || !ctrl.errors) return null;
    if (ctrl.errors['required']) return 'This field is required';
    if (ctrl.errors['min']) return 'Price cannot be negative';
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
    const payload = this.form.getRawValue() as Product;
    const req$ = this.isEdit && this.productId
      ? this.service.update(this.productId, payload)
      : this.service.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.toast.success(`Product ${saved.sku} saved.`);
        this.router.navigate(['/products', saved.productId]);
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
