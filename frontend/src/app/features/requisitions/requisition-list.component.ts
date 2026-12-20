import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { PurchaseRequisition } from '../../core/models/procurement.models';
import { RequisitionService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-requisition-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatDialogModule, PageHeaderComponent, DataTableComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Purchase Requisitions"
      subtitle="Internal department requests from draft through approval."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Requisitions' }]">
      <a routerLink="/requisitions/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        New Requisition
      </a>
    </app-page-header>

    <app-data-table
      [columns]="columns"
      [rows]="requisitions"
      [loading]="loading"
      [searchTerm]="search"
      searchPlaceholder="Search request #, item, department, requester..."
      [sortKey]="sortKey"
      [sortDir]="sortDir"
      [page]="page"
      [size]="size"
      [totalElements]="totalElements"
      [totalPages]="totalPages"
      emptyIcon="assignment"
      emptyTitle="No requisitions found"
      (searchChange)="onSearch($event)"
      (sortChange)="onSort($event)"
      (pageChange)="onPage($event)">

      <select table-filters class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="SUBMITTED">Submitted</option>
        <option value="APPROVED">Approved</option>
        <option value="REJECTED">Rejected</option>
        <option value="CLOSED">Closed</option>
        <option value="CANCELLED">Cancelled</option>
      </select>

      <ng-template let-r>
        <td><a [routerLink]="['/requisitions', r.requisitionId]" class="code-link">{{ r.requestNumber }}</a></td>
        <td>
          <strong>{{ r.itemDescription }}</strong>
          <span class="sub-line muted-text" *ngIf="r.productSku">{{ r.productSku }}</span>
        </td>
        <td>{{ r.department }}</td>
        <td>{{ r.requestedBy }}</td>
        <td>{{ r.requiredDate }}</td>
        <td style="text-align:right" class="number-font">{{ r.quantity }}</td>
        <td style="text-align:right" class="number-font">₹{{ r.estimatedPrice | number:'1.2-2' }}</td>
        <td><app-status-badge [status]="r.status"></app-status-badge></td>
        <td class="actions-cell">
          <a [routerLink]="['/requisitions', r.requisitionId, 'comparison']" class="icon-btn" title="Compare Quotations" *ngIf="(r.quotationCount || 0) > 0">
            <span class="material-icons-round">compare_arrows</span>
          </a>
          <a [routerLink]="['/requisitions', r.requisitionId]" class="icon-btn" title="View / Workflow">
            <span class="material-icons-round">visibility</span>
          </a>
          <a [routerLink]="['/requisitions', r.requisitionId, 'edit']" class="icon-btn" title="Edit">
            <span class="material-icons-round">edit</span>
          </a>
          <button type="button" class="icon-btn danger" title="Delete DRAFT" *ngIf="r.status === 'DRAFT'" (click)="confirmDelete(r)">
            <span class="material-icons-round">delete_outline</span>
          </button>
        </td>
      </ng-template>
    </app-data-table>
  `,
  styles: [`
    .filter-select { width: auto; min-width: 150px; }
    .code-link { font-weight: 600; color: var(--primary-hover); }
    .sub-line { display: block; font-size: 11px; }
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
export class RequisitionListComponent implements OnInit {
  private readonly service = inject(RequisitionService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  columns: TableColumn[] = [
    { key: 'requestNumber', label: 'Request #', sortable: true },
    { key: 'itemDescription', label: 'Item' },
    { key: 'department', label: 'Department', sortable: true },
    { key: 'requestedBy', label: 'Requested By', sortable: true },
    { key: 'requiredDate', label: 'Required', sortable: true },
    { key: 'quantity', label: 'Qty', sortable: true, align: 'right' },
    { key: 'estimatedPrice', label: 'Est. Price', sortable: true, align: 'right' },
    { key: 'status', label: 'Status', sortable: true }
  ];

  requisitions: PurchaseRequisition[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'requisitionId';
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
        this.requisitions = res.content;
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

  confirmDelete(r: PurchaseRequisition): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${r.requestNumber}?`,
        message: 'Only DRAFT requisitions with no quotations or purchase orders can be deleted.',
        confirmLabel: 'Delete Draft',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !r.requisitionId) return;
      this.service.delete(r.requisitionId).subscribe({
        next: () => {
          this.toast.success(`Requisition ${r.requestNumber} deleted.`);
          this.load();
        }
      });
    });
  }
}
