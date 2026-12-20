import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { PurchaseOrder } from '../../core/models/procurement.models';
import { PurchaseOrderService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-po-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatDialogModule, PageHeaderComponent, DataTableComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Purchase Orders"
      subtitle="Overdue open orders are highlighted in soft blush."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Purchase Orders' }]">
      <a routerLink="/purchase-orders/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Create PO
      </a>
    </app-page-header>

    <app-data-table
      [columns]="columns"
      [rows]="orders"
      [loading]="loading"
      [searchTerm]="search"
      searchPlaceholder="Search PO #, supplier, or request #..."
      [sortKey]="sortKey"
      [sortDir]="sortDir"
      [page]="page"
      [size]="size"
      [totalElements]="totalElements"
      [totalPages]="totalPages"
      [isRowOverdue]="isOverdue"
      emptyIcon="receipt_long"
      emptyTitle="No purchase orders found"
      (searchChange)="onSearch($event)"
      (sortChange)="onSort($event)"
      (pageChange)="onPage($event)">

      <select table-filters class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="ISSUED">Issued</option>
        <option value="PARTIALLY_RECEIVED">Partially Received</option>
        <option value="RECEIVED">Received</option>
        <option value="CANCELLED">Cancelled</option>
      </select>

      <ng-template let-po>
        <td>
          <a [routerLink]="['/purchase-orders', po.purchaseOrderId]" class="code-link">{{ po.poNumber }}</a>
          <span class="overdue-chip" *ngIf="po.overdue">Overdue</span>
        </td>
        <td><strong>{{ po.supplierName }}</strong></td>
        <td class="muted-text">{{ po.requestNumber }}</td>
        <td>{{ po.orderDate }}</td>
        <td [class.late-date]="po.overdue">{{ po.expectedDeliveryDate }}</td>
        <td style="text-align:right" class="number-font"><strong>₹{{ po.totalAmount | number:'1.2-2' }}</strong></td>
        <td><app-status-badge [status]="po.status"></app-status-badge></td>
        <td class="actions-cell">
          <a [routerLink]="['/purchase-orders', po.purchaseOrderId]" class="icon-btn" title="View / Update">
            <span class="material-icons-round">visibility</span>
          </a>
          <button type="button" class="icon-btn danger" title="Delete DRAFT" *ngIf="po.status === 'DRAFT'" (click)="confirmDelete(po)">
            <span class="material-icons-round">delete_outline</span>
          </button>
        </td>
      </ng-template>
    </app-data-table>

    <div class="summary-bar cream-card" *ngIf="!loading && orders.length > 0">
      <span class="muted-text">Page Open Order Total</span>
      <strong class="number-font">₹{{ pageOpenTotal | number:'1.2-2' }}</strong>
    </div>
  `,
  styles: [`
    .filter-select { width: auto; min-width: 170px; }
    .code-link { font-weight: 600; color: var(--primary-hover); }
    .overdue-chip {
      display: inline-block; margin-left: 8px; padding: 2px 8px;
      border-radius: var(--radius-pill); background: var(--accent-blush-soft);
      color: var(--accent-blush-text); font-size: 11px; font-weight: 700;
    }
    .late-date { color: var(--accent-blush-text); font-weight: 600; }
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
    .summary-bar { margin-top: var(--space-4); display: flex; justify-content: flex-end; align-items: center; gap: 14px; padding: 14px 20px; }
    .summary-bar strong { font-size: var(--text-lg); }
  `]
})
export class PoListComponent implements OnInit {
  private readonly service = inject(PurchaseOrderService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  columns: TableColumn[] = [
    { key: 'poNumber', label: 'PO #', sortable: true },
    { key: 'supplierName', label: 'Supplier' },
    { key: 'requestNumber', label: 'Requisition' },
    { key: 'orderDate', label: 'Order Date', sortable: true },
    { key: 'expectedDeliveryDate', label: 'Expected Delivery', sortable: true },
    { key: 'totalAmount', label: 'Amount', sortable: true, align: 'right' },
    { key: 'status', label: 'Status', sortable: true }
  ];

  orders: PurchaseOrder[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'purchaseOrderId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  isOverdue = (row: PurchaseOrder): boolean => Boolean(row?.overdue);

  get pageOpenTotal(): number {
    return this.orders
      .filter((po) => po.status === 'DRAFT' || po.status === 'ISSUED' || po.status === 'PARTIALLY_RECEIVED')
      .reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);
  }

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
        this.orders = res.content;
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

  confirmDelete(po: PurchaseOrder): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${po.poNumber}?`,
        message: 'Only DRAFT purchase orders can be deleted.',
        confirmLabel: 'Delete Draft',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !po.purchaseOrderId) return;
      this.service.delete(po.purchaseOrderId).subscribe({
        next: () => {
          this.toast.success(`Purchase Order ${po.poNumber} deleted.`);
          this.load();
        }
      });
    });
  }
}
