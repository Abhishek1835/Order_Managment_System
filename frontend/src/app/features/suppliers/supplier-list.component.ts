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
      subtitle="Maintain approved manufacturing suppliers and contact information."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Suppliers' }]">
      <a routerLink="/suppliers/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Add Supplier
      </a>
    </app-page-header>

    <app-data-table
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

      <select table-filters class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>

      <ng-template let-s>
        <td><a [routerLink]="['/suppliers', s.supplierId]" class="code-link">{{ s.supplierCode }}</a></td>
        <td><strong>{{ s.companyName }}</strong></td>
        <td>{{ s.contactPerson }}</td>
        <td class="muted-text">{{ s.email }}</td>
        <td>{{ s.city }}</td>
        <td><app-status-badge [status]="s.status"></app-status-badge></td>
        <td class="actions-cell">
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

  suppliers: Supplier[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'supplierId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  ngOnInit(): void {
    this.load();
  }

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
          this.load();
        }
      });
    });
  }
}
