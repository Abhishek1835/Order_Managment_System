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
      subtitle="Explore catalog items in a 3D grid or checklist table view."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Products' }]">
      <a routerLink="/products/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Add Product
      </a>
    </app-page-header>

    <!-- HUD Toolbar -->
    <div class="hud-toolbar">
      <div class="hud-search">
        <span class="material-icons-round">search</span>
        <input type="text" [(ngModel)]="search" (ngModelChange)="onSearch($event)" placeholder="Search SKU, name, or unit..." />
      </div>

      <select class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>

      <label class="select-all-chip" *ngIf="products.length > 0">
        <input type="checkbox" [checked]="allSelected" (change)="toggleAll()" />
        <span>Select page</span>
      </label>

      <div class="view-switch" role="group" aria-label="View mode">
        <button type="button" [class.active]="viewMode === 'grid'" (click)="viewMode = 'grid'">
          <span class="material-icons-round">grid_view</span> 3D Grid
        </button>
        <button type="button" [class.active]="viewMode === 'table'" (click)="viewMode = 'table'">
          <span class="material-icons-round">checklist</span> List
        </button>
      </div>
    </div>

    <!-- Checklist Selection Bar -->
    <div class="checklist-bar" *ngIf="selectedIds.size > 0">
      <div class="cl-left">
        <span class="material-icons-round">task_alt</span>
        <span>{{ selectedIds.size }} product{{ selectedIds.size > 1 ? 's' : '' }} checked &middot; Catalog Value: ₹{{ selectedTotal | number:'1.2-2' }}</span>
      </div>
      <div class="cl-actions">
        <button type="button" class="btn-secondary-soft" (click)="clearSelection()">Clear</button>
      </div>
    </div>

    <!-- 3D CARD GRID VIEW -->
    <ng-container *ngIf="viewMode === 'grid'">
      <div class="grid-3d" *ngIf="!loading && products.length > 0">
        <article class="card-3d"
                 *ngFor="let p of products"
                 [ngClass]="p.active ? 'tone-sage' : 'tone-blush'"
                 [class.checked]="isSelected(p.productId)">
          <div class="c3d-head">
            <div class="c3d-check-wrap">
              <input type="checkbox" [checked]="isSelected(p.productId)" (change)="toggleOne(p.productId)" [attr.aria-label]="'Select ' + p.productName" />
              <div>
                <span class="c3d-code">{{ p.sku }}</span>
                <h3 class="c3d-title">{{ p.productName }}</h3>
              </div>
            </div>
            <app-status-badge [status]="p.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
          </div>

          <p class="c3d-sub" *ngIf="p.description">{{ p.description }}</p>

          <div class="c3d-meta">
            <div><span class="m-label">Standard Price</span><span class="c3d-price">₹{{ p.standardPrice | number:'1.2-2' }}</span></div>
            <div><span class="m-label">Unit</span><span class="m-val">{{ p.unit }}</span></div>
          </div>

          <div class="c3d-foot">
            <button type="button" class="c3d-popbtn" (click)="popout = p">
              <span class="material-icons-round">open_in_new</span> Pop Out
            </button>
            <div class="c3d-actions">
              <a [routerLink]="['/products', p.productId]" class="icon-btn" title="View">
                <span class="material-icons-round">visibility</span>
              </a>
              <a [routerLink]="['/products', p.productId, 'edit']" class="icon-btn" title="Edit">
                <span class="material-icons-round">edit</span>
              </a>
              <button type="button" class="icon-btn danger" title="Delete" (click)="confirmDelete(p)">
                <span class="material-icons-round">delete_outline</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-grid" *ngIf="!loading && products.length === 0">
        <span class="material-icons-round">category</span>
        <h3>No products found</h3>
        <p>Try clearing your search or status filter.</p>
      </div>

      <div class="grid-3d" *ngIf="loading">
        <div class="card-3d" *ngFor="let i of [1,2,3,4,5,6]">
          <div class="skeleton-shimmer" style="height:22px; width:55%"></div>
          <div class="skeleton-shimmer" style="height:64px; width:100%"></div>
          <div class="skeleton-shimmer" style="height:26px; width:40%"></div>
        </div>
      </div>

      <div class="grid-pager" *ngIf="!loading && totalElements > 0">
        <span>Showing page {{ page + 1 }} of {{ totalPages || 1 }} ({{ totalElements }} products)</span>
        <div class="pg-btns">
          <button type="button" class="btn-secondary-soft" [disabled]="page === 0" (click)="onPage(page - 1)">Prev</button>
          <button type="button" class="btn-secondary-soft" [disabled]="page + 1 >= totalPages" (click)="onPage(page + 1)">Next</button>
        </div>
      </div>
    </ng-container>

    <!-- CHECKLIST TABLE VIEW -->
    <app-data-table
      *ngIf="viewMode === 'table'"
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

      <ng-template let-p>
        <td>
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" [checked]="isSelected(p.productId)" (change)="toggleOne(p.productId)" style="accent-color:var(--primary)" />
            <a [routerLink]="['/products', p.productId]" class="code-link">{{ p.sku }}</a>
          </label>
        </td>
        <td><strong>{{ p.productName }}</strong></td>
        <td class="muted-text">{{ p.unit }}</td>
        <td style="text-align:right" class="number-font">₹{{ p.standardPrice | number:'1.2-2' }}</td>
        <td><app-status-badge [status]="p.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></td>
        <td class="actions-cell">
          <button type="button" class="icon-btn" title="Pop Out Quick View" (click)="popout = p">
            <span class="material-icons-round">open_in_new</span>
          </button>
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

    <!-- 3D POP-OUT QUICK VIEW -->
    <div class="popout-backdrop" *ngIf="popout as p" (click)="popout = null">
      <div class="popout-panel" (click)="$event.stopPropagation()">
        <div class="popout-head">
          <div>
            <span class="c3d-code">{{ p.sku }}</span>
            <h2 style="margin:2px 0 6px">{{ p.productName }}</h2>
            <app-status-badge [status]="p.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
          </div>
          <button type="button" class="popout-close" (click)="popout = null" aria-label="Close quick view">
            <span class="material-icons-round">close</span>
          </button>
        </div>

        <div class="popout-grid">
          <div><span class="pg-label">Standard Price</span><span class="pg-val number-font">₹{{ p.standardPrice | number:'1.2-2' }}</span></div>
          <div><span class="pg-label">Unit</span><span class="pg-val">{{ p.unit }}</span></div>
          <div class="pg-full"><span class="pg-label">Description</span><span class="pg-val">{{ p.description || 'No description provided.' }}</span></div>
        </div>

        <div class="popout-footer">
          <button type="button" class="btn-secondary-soft" (click)="popout = null">Close</button>
          <a [routerLink]="['/products', p.productId, 'edit']" class="btn-secondary-soft" (click)="popout = null">Edit</a>
          <a [routerLink]="['/products', p.productId]" class="btn-primary-soft" (click)="popout = null">Open Full Page</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .filter-select { width: auto; min-width: 145px; }
    .code-link { font-weight: 600; color: var(--primary); }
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

  viewMode: 'grid' | 'table' = 'grid';
  popout: Product | null = null;
  selectedIds = new Set<number>();

  products: Product[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'productId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 12;
  totalElements = 0;
  totalPages = 0;

  get allSelected(): boolean {
    return this.products.length > 0 && this.products.every((p) => !!p.productId && this.selectedIds.has(p.productId));
  }

  get selectedTotal(): number {
    return this.products
      .filter((p) => p.productId && this.selectedIds.has(p.productId))
      .reduce((sum, p) => sum + Number(p.standardPrice || 0), 0);
  }

  isSelected(id?: number): boolean { return !!id && this.selectedIds.has(id); }

  toggleOne(id?: number): void {
    if (!id) return;
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleAll(): void {
    if (this.allSelected) {
      this.products.forEach((p) => p.productId && this.selectedIds.delete(p.productId));
    } else {
      this.products.forEach((p) => p.productId && this.selectedIds.add(p.productId));
    }
  }

  clearSelection(): void { this.selectedIds.clear(); }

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
          this.selectedIds.delete(p.productId!);
          this.load();
        }
      });
    });
  }
}
