import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/procurement.models';
import { ProductService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatDialogModule, PageHeaderComponent, DataTableComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Products"
      subtitle="Manufacturing catalog of raw materials, components, tooling, and PPE."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Products' }]">
      <a routerLink="/products/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Add Product
      </a>
    </app-page-header>

    <app-data-table
      [columns]="columns"
      [rows]="products"
      [loading]="loading"
      [searchTerm]="search"
      searchPlaceholder="Search SKU, name, or unit..."
      [sortKey]="sortKey"
      [sortDir]="sortDir"
      [page]="page"
      [size]="size"
      [totalElements]="totalElements"
      [totalPages]="totalPages"
      emptyIcon="category"
      emptyTitle="No products found"
      (searchChange)="onSearch($event)"
      (sortChange)="onSort($event)"
      (pageChange)="onPage($event)">

      <select table-filters class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>

      <ng-template let-p>
        <td><a [routerLink]="['/products', p.productId]" class="code-link">{{ p.sku }}</a></td>
        <td><strong>{{ p.productName }}</strong></td>
        <td class="muted-text">{{ p.unit }}</td>
        <td style="text-align:right" class="number-font">₹{{ p.standardPrice | number:'1.2-2' }}</td>
        <td><app-status-badge [status]="p.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></td>
        <td class="actions-cell">
          <a [routerLink]="['/products', p.productId]" class="icon-btn" title="View">
            <span class="material-icons-round">visibility</span>
          </a>
          <a [routerLink]="['/products', p.productId, 'edit']" class="icon-btn" title="Edit">
            <span class="material-icons-round">edit</span>
          </a>
          <button type="button" class="icon-btn danger" title="Delete" (click)="confirmDelete(p)">
            <span class="material-icons-round">delete_outline</span>
          </button>
        </td>
      </ng-template>
    </app-data-table>
  `,
  styles: [`
    .filter-select { width: auto; min-width: 150px; }
    .code-link { font-weight: 600; color: var(--primary-hover); }
    .actions-cell { text-align: right; white-space: nowrap; }
    .icon-btn {
      display: inline-flex; align-items: center; justify-content: center;
      width: 32px; height: 32px; border-radius: 8px;
      background: transparent; border: none; color: var(--text-muted);
      cursor: pointer; transition: background 180ms ease, color 180ms ease;
    }
    .icon-btn:hover { background: var(--surface-hover); color: var(--text); }
    .icon-btn.danger:hover { background: var(--accent-blush-soft); color: var(--accent-blush-text); }
    .icon-btn .material-icons-round { font-size: 18px; }
  `]
})
export class ProductListComponent implements OnInit {
  private readonly service = inject(ProductService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  columns: TableColumn[] = [
    { key: 'sku', label: 'SKU', sortable: true },
    { key: 'productName', label: 'Product Name', sortable: true },
    { key: 'unit', label: 'Unit', sortable: true },
    { key: 'standardPrice', label: 'Standard Price', sortable: true, align: 'right' },
    { key: 'active', label: 'Status', sortable: true }
  ];

  products: Product[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'productId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.service.list({
      search: this.search,
      status: this.statusFilter,
      page: this.page,
      size: this.size,
      sort: `${this.sortKey},${this.sortDir}`
    }).subscribe({
      next: (res) => {
        this.products = res.content;
        this.totalElements = res.totalElements;
        this.totalPages = res.totalPages;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  onSearch(term: string): void { this.search = term; this.page = 0; this.load(); }
  onFilter(): void { this.page = 0; this.load(); }
  onSort(s: { key: string; dir: 'asc' | 'desc' }): void { this.sortKey = s.key; this.sortDir = s.dir; this.load(); }
  onPage(p: number): void { this.page = p; this.load(); }

  confirmDelete(p: Product): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${p.sku}?`,
        message: `Are you sure you want to delete "${p.productName}"? Products referenced by requisitions cannot be deleted.`,
        confirmLabel: 'Delete Product',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !p.productId) return;
      this.service.delete(p.productId).subscribe({
        next: () => {
          this.toast.success(`Product ${p.sku} deleted.`);
          this.load();
        }
      });
    });
  }
}
