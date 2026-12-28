import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Supplier } from '../../core/models/procurement.models';
import { SupplierService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-supplier-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatDialogModule, PageHeaderComponent, DataTableComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Suppliers"
      subtitle="Browse vendors in a 3D card grid or switch to checklist table view."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Suppliers' }]">
      <a routerLink="/suppliers/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Add Supplier
      </a>
    </app-page-header>

    <!-- HUD Toolbar -->
    <div class="hud-toolbar">
      <div class="hud-search">
        <span class="material-icons-round">search</span>
        <input type="text" [(ngModel)]="search" (ngModelChange)="onSearch($event)" placeholder="Search code, company, contact, or city..." />
      </div>

      <select class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>

      <label class="select-all-chip" *ngIf="suppliers.length > 0">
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
        <span>{{ selectedIds.size }} supplier{{ selectedIds.size > 1 ? 's' : '' }} checked</span>
      </div>
      <div class="cl-actions">
        <button type="button" class="btn-secondary-soft" (click)="clearSelection()">Clear</button>
      </div>
    </div>

    <!-- 3D CARD GRID VIEW -->
    <ng-container *ngIf="viewMode === 'grid'">
      <div class="grid-3d" *ngIf="!loading && suppliers.length > 0">
        <article class="card-3d"
                 *ngFor="let s of suppliers"
                 [ngClass]="s.status === 'ACTIVE' ? 'tone-sage' : 'tone-blush'"
                 [class.checked]="isSelected(s.supplierId)">
          <div class="c3d-head">
            <div class="c3d-check-wrap">
              <input type="checkbox" [checked]="isSelected(s.supplierId)" (change)="toggleOne(s.supplierId)" [attr.aria-label]="'Select ' + s.companyName" />
              <div>
                <span class="c3d-code">{{ s.supplierCode }}</span>
                <h3 class="c3d-title">{{ s.companyName }}</h3>
              </div>
            </div>
            <app-status-badge [status]="s.status"></app-status-badge>
          </div>

          <div class="c3d-meta">
            <div><span class="m-label">Contact</span><span class="m-val">{{ s.contactPerson }}</span></div>
            <div><span class="m-label">City</span><span class="m-val">{{ s.city }}</span></div>
            <div style="grid-column: 1 / -1"><span class="m-label">Email</span><span class="m-val">{{ s.email }}</span></div>
          </div>

          <div class="c3d-foot">
            <button type="button" class="c3d-popbtn" (click)="popout = s">
              <span class="material-icons-round">open_in_new</span> Pop Out
            </button>
            <div class="c3d-actions">
              <a [routerLink]="['/suppliers', s.supplierId]" class="icon-btn" title="Full Details">
                <span class="material-icons-round">visibility</span>
              </a>
              <a [routerLink]="['/suppliers', s.supplierId, 'edit']" class="icon-btn" title="Edit">
                <span class="material-icons-round">edit</span>
              </a>
              <button type="button" class="icon-btn danger" title="Delete" (click)="confirmDelete(s)">
                <span class="material-icons-round">delete_outline</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-grid" *ngIf="!loading && suppliers.length === 0">
        <span class="material-icons-round">storefront</span>
        <h3>No suppliers found</h3>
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
        <span>Showing page {{ page + 1 }} of {{ totalPages || 1 }} ({{ totalElements }} suppliers)</span>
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
      [rows]="suppliers"
      [loading]="loading"
      [searchTerm]="search"
      searchPlaceholder="Search code, company, contact, or city..."
      [sortKey]="sortKey"
      [sortDir]="sortDir"
      [page]="page"
      [size]="size"
      [totalElements]="totalElements"
      [totalPages]="totalPages"
      emptyIcon="storefront"
      emptyTitle="No suppliers found"
      (searchChange)="onSearch($event)"
      (sortChange)="onSort($event)"
      (pageChange)="onPage($event)">

      <ng-template let-s>
        <td>
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" [checked]="isSelected(s.supplierId)" (change)="toggleOne(s.supplierId)" style="accent-color:var(--primary)" />
            <a [routerLink]="['/suppliers', s.supplierId]" class="code-link">{{ s.supplierCode }}</a>
          </label>
        </td>
        <td><strong>{{ s.companyName }}</strong></td>
        <td>{{ s.contactPerson }}</td>
        <td class="muted-text">{{ s.email }}</td>
        <td>{{ s.city }}</td>
        <td><app-status-badge [status]="s.status"></app-status-badge></td>
        <td class="actions-cell">
          <button type="button" class="icon-btn" title="Pop Out Quick View" (click)="popout = s">
            <span class="material-icons-round">open_in_new</span>
          </button>
          <a [routerLink]="['/suppliers', s.supplierId]" class="icon-btn" title="View">
            <span class="material-icons-round">visibility</span>
          </a>
          <a [routerLink]="['/suppliers', s.supplierId, 'edit']" class="icon-btn" title="Edit">
            <span class="material-icons-round">edit</span>
          </a>
          <button type="button" class="icon-btn danger" title="Delete" (click)="confirmDelete(s)">
            <span class="material-icons-round">delete_outline</span>
          </button>
        </td>
      </ng-template>
    </app-data-table>

    <!-- 3D POP-OUT QUICK VIEW -->
    <div class="popout-backdrop" *ngIf="popout as s" (click)="popout = null">
      <div class="popout-panel" (click)="$event.stopPropagation()">
        <div class="popout-head">
          <div>
            <span class="c3d-code">{{ s.supplierCode }}</span>
            <h2 style="margin:2px 0 6px">{{ s.companyName }}</h2>
            <app-status-badge [status]="s.status"></app-status-badge>
          </div>
          <button type="button" class="popout-close" (click)="popout = null" aria-label="Close quick view">
            <span class="material-icons-round">close</span>
          </button>
        </div>

        <div class="popout-grid">
          <div><span class="pg-label">Contact Person</span><span class="pg-val">{{ s.contactPerson }}</span></div>
          <div><span class="pg-label">Phone</span><span class="pg-val">{{ s.phone }}</span></div>
          <div class="pg-full"><span class="pg-label">Email</span><span class="pg-val">{{ s.email }}</span></div>
          <div><span class="pg-label">City</span><span class="pg-val">{{ s.city }}</span></div>
          <div><span class="pg-label">State</span><span class="pg-val">{{ s.state || '—' }}</span></div>
          <div class="pg-full"><span class="pg-label">Address</span><span class="pg-val">{{ s.address }}</span></div>
        </div>

        <div class="popout-footer">
          <button type="button" class="btn-secondary-soft" (click)="popout = null">Close</button>
          <a [routerLink]="['/suppliers', s.supplierId, 'edit']" class="btn-secondary-soft" (click)="popout = null">Edit</a>
          <a [routerLink]="['/suppliers', s.supplierId]" class="btn-primary-soft" (click)="popout = null">Open Full Page</a>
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
export class SupplierListComponent implements OnInit {
  private readonly service = inject(SupplierService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  columns: TableColumn[] = [
    { key: 'supplierCode', label: 'Code', sortable: true },
    { key: 'companyName', label: 'Company', sortable: true },
    { key: 'contactPerson', label: 'Contact', sortable: true },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'City', sortable: true },
    { key: 'status', label: 'Status', sortable: true }
  ];

  viewMode: 'grid' | 'table' = 'grid';
  popout: Supplier | null = null;
  selectedIds = new Set<number>();

  suppliers: Supplier[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'supplierId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 12;
  totalElements = 0;
  totalPages = 0;

  get allSelected(): boolean {
    return this.suppliers.length > 0 && this.suppliers.every((s) => !!s.supplierId && this.selectedIds.has(s.supplierId));
  }

  isSelected(id?: number): boolean { return !!id && this.selectedIds.has(id); }

  toggleOne(id?: number): void {
    if (!id) return;
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleAll(): void {
    if (this.allSelected) {
      this.suppliers.forEach((s) => s.supplierId && this.selectedIds.delete(s.supplierId));
    } else {
      this.suppliers.forEach((s) => s.supplierId && this.selectedIds.add(s.supplierId));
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
        this.suppliers = res.content;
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

  confirmDelete(s: Supplier): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${s.supplierCode}?`,
        message: `Are you sure you want to delete "${s.companyName}"? Suppliers referenced by quotations or purchase orders cannot be deleted.`,
        confirmLabel: 'Delete Supplier',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !s.supplierId) return;
      this.service.delete(s.supplierId).subscribe({
        next: () => {
          this.toast.success(`Supplier ${s.supplierCode} deleted.`);
          this.selectedIds.delete(s.supplierId!);
          this.load();
        }
      });
    });
  }
}
