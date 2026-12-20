import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product } from '../../core/models/procurement.models';
import { ProductService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatDialogModule, PageHeaderComponent, StatusBadgeComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header
      [title]="product?.productName || 'Product Detail'"
      [subtitle]="product?.sku || ''"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Products', link: '/products' }, { label: product?.sku || 'Detail' }]">
      <ng-container *ngIf="product">
        <a [routerLink]="['/products', product.productId, 'edit']" class="btn-secondary-soft">
          <span class="material-icons-round">edit</span> Edit
        </a>
        <button type="button" class="btn-danger-soft" (click)="deleteProduct()">
          <span class="material-icons-round">delete_outline</span> Delete
        </button>
      </ng-container>
    </app-page-header>

    <div class="cream-card" *ngIf="loading"><app-skeleton-loader [rows]="4"></app-skeleton-loader></div>

    <div class="cream-card animate-enter" *ngIf="!loading && product">
      <div class="detail-head">
        <h2>Catalog Specification</h2>
        <app-status-badge [status]="product.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
      </div>
      <dl class="info-list">
        <div><dt>SKU</dt><dd><strong>{{ product.sku }}</strong></dd></div>
        <div><dt>Unit of Measure</dt><dd>{{ product.unit }}</dd></div>
        <div><dt>Standard Price</dt><dd class="number-font"><strong>₹{{ product.standardPrice | number:'1.2-2' }}</strong></dd></div>
        <div class="full"><dt>Description</dt><dd>{{ product.description || '—' }}</dd></div>
      </dl>
    </div>
  `,
  styles: [`
    .detail-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4); }
    .info-list { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); margin: 0; }
    .info-list .full { grid-column: 1 / -1; }
    .info-list dt { font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px; }
    .info-list dd { margin: 0; color: var(--text); }
    @media (max-width: 720px) { .info-list { grid-template-columns: 1fr; } }
  `]
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(ProductService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  product: Product | null = null;
  loading = true;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.getById(id).subscribe({
      next: (p) => { this.product = p; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  deleteProduct(): void {
    if (!this.product?.productId) return;
    const p = this.product;
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${p.sku}?`,
        message: `Are you sure you want to delete "${p.productName}"?`,
        confirmLabel: 'Delete',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !p.productId) return;
      this.service.delete(p.productId).subscribe({
        next: () => {
          this.toast.success(`Product ${p.sku} deleted.`);
          this.router.navigate(['/products']);
        }
      });
    });
  }
}
