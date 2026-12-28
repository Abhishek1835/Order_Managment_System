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
      subtitle="3D order cards with delivery checklists, overdue alerts & pop-out details."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Purchase Orders' }]">
      <a routerLink="/purchase-orders/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Create PO
      </a>
    </app-page-header>

    <!-- HUD Toolbar -->
    <div class="hud-toolbar">
      <div class="hud-search">
        <span class="material-icons-round">search</span>
        <input type="text" [(ngModel)]="search" (ngModelChange)="onSearch($event)" placeholder="Search PO #, supplier, or request #..." />
      </div>

      <select class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="ISSUED">Issued</option>
        <option value="PARTIALLY_RECEIVED">Partially Received</option>
        <option value="RECEIVED">Received</option>
        <option value="CANCELLED">Cancelled</option>
      </select>

      <label class="select-all-chip" *ngIf="orders.length > 0">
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
        <span>{{ selectedIds.size }} order{{ selectedIds.size > 1 ? 's' : '' }} checked &middot; Selected Value: ₹{{ selectedTotal | number:'1.2-2' }}</span>
      </div>
      <div class="cl-actions">
        <button type="button" class="btn-secondary-soft" (click)="clearSelection()">Clear</button>
      </div>
    </div>

    <!-- 3D CARD GRID VIEW -->
    <ng-container *ngIf="viewMode === 'grid'">
      <div class="grid-3d" *ngIf="!loading && orders.length > 0">
        <article class="card-3d"
                 *ngFor="let po of orders"
                 [ngClass]="toneFor(po)"
                 [class.overdue]="po.overdue"
                 [class.checked]="isSelected(po.purchaseOrderId)">
          <div class="c3d-head">
            <div class="c3d-check-wrap">
              <input type="checkbox" [checked]="isSelected(po.purchaseOrderId)" (change)="toggleOne(po.purchaseOrderId)" [attr.aria-label]="'Select ' + po.poNumber" />
              <div>
                <span class="c3d-code">{{ po.poNumber }}</span>
                <span class="overdue-chip" *ngIf="po.overdue">Overdue</span>
                <h3 class="c3d-title">{{ po.supplierName }}</h3>
              </div>
            </div>
            <app-status-badge [status]="po.status"></app-status-badge>
          </div>

          <!-- Delivery Pipeline Checklist Pips -->
          <div class="c3d-steps" [title]="'Order Status: ' + po.status">
            <span class="step-pip" *ngFor="let s of [0,1,2,3]" [ngClass]="stepClass(po.status, s)"></span>
          </div>

          <div class="c3d-meta">
            <div><span class="m-label">Total Amount</span><span class="c3d-price">₹{{ po.totalAmount | number:'1.0-0' }}</span></div>
            <div><span class="m-label">Requisition</span><span class="m-val">{{ po.requestNumber }}</span></div>
            <div><span class="m-label">Order Date</span><span class="m-val">{{ po.orderDate }}</span></div>
            <div><span class="m-label">Expected</span><span class="m-val" [class.late-date]="po.overdue">{{ po.expectedDeliveryDate }}</span></div>
          </div>

          <div class="c3d-foot">
            <button type="button" class="c3d-popbtn" (click)="popout = po">
              <span class="material-icons-round">open_in_new</span> Pop Out
            </button>
            <div class="c3d-actions">
              <a [routerLink]="['/purchase-orders', po.purchaseOrderId]" class="icon-btn" title="Open 3D Pipeline">
                <span class="material-icons-round">visibility</span>
              </a>
              <button type="button" class="icon-btn danger" title="Delete DRAFT" *ngIf="po.status === 'DRAFT'" (click)="confirmDelete(po)">
                <span class="material-icons-round">delete_outline</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-grid" *ngIf="!loading && orders.length === 0">
        <span class="material-icons-round">receipt_long</span>
        <h3>No purchase orders found</h3>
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
        <span>Showing page {{ page + 1 }} of {{ totalPages || 1 }} ({{ totalElements }} orders)</span>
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

      <ng-template let-po>
        <td>
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" [checked]="isSelected(po.purchaseOrderId)" (change)="toggleOne(po.purchaseOrderId)" style="accent-color:var(--primary)" />
            <a [routerLink]="['/purchase-orders', po.purchaseOrderId]" class="code-link">{{ po.poNumber }}</a>
          </label>
          <span class="overdue-chip" *ngIf="po.overdue">Overdue</span>
        </td>
        <td><strong>{{ po.supplierName }}</strong></td>
        <td class="muted-text">{{ po.requestNumber }}</td>
        <td>{{ po.orderDate }}</td>
        <td [class.late-date]="po.overdue">{{ po.expectedDeliveryDate }}</td>
        <td style="text-align:right" class="number-font"><strong>₹{{ po.totalAmount | number:'1.2-2' }}</strong></td>
        <td><app-status-badge [status]="po.status"></app-status-badge></td>
        <td class="actions-cell">
          <button type="button" class="icon-btn" title="Pop Out Quick View" (click)="popout = po">
            <span class="material-icons-round">open_in_new</span>
          </button>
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

    <!-- 3D POP-OUT QUICK VIEW -->
    <div class="popout-backdrop" *ngIf="popout as po" (click)="popout = null">
      <div class="popout-panel" (click)="$event.stopPropagation()">
        <div class="popout-head">
          <div>
            <span class="c3d-code">{{ po.poNumber }}</span>
            <span class="overdue-chip" *ngIf="po.overdue">Overdue</span>
            <h2 style="margin:2px 0 6px">{{ po.supplierName }}</h2>
            <app-status-badge [status]="po.status"></app-status-badge>
          </div>
          <button type="button" class="popout-close" (click)="popout = null" aria-label="Close quick view">
            <span class="material-icons-round">close</span>
          </button>
        </div>

        <div class="c3d-steps" style="margin-bottom:8px">
          <span class="step-pip" *ngFor="let s of [0,1,2,3]" [ngClass]="stepClass(po.status, s)"></span>
        </div>

        <div class="popout-grid">
          <div><span class="pg-label">Total Amount</span><span class="pg-val number-font">₹{{ po.totalAmount | number:'1.2-2' }}</span></div>
          <div><span class="pg-label">Requisition</span><span class="pg-val">{{ po.requestNumber }}</span></div>
          <div><span class="pg-label">Order Date</span><span class="pg-val">{{ po.orderDate }}</span></div>
          <div><span class="pg-label">Expected Delivery</span><span class="pg-val" [class.late-date]="po.overdue">{{ po.expectedDeliveryDate }}</span></div>
          <div class="pg-full" *ngIf="po.deliverySiteName"><span class="pg-label">Receiving Plant</span><span class="pg-val">{{ po.deliverySiteName }}</span></div>
        </div>

        <div class="popout-footer">
          <button type="button" class="btn-secondary-soft" (click)="popout = null">Close</button>
          <a [routerLink]="['/purchase-orders', po.purchaseOrderId]" class="btn-primary-soft" (click)="popout = null">Open 3D Pipeline</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .filter-select { width: auto; min-width: 170px; }
    .code-link { font-weight: 600; color: var(--primary); }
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

  viewMode: 'grid' | 'table' = 'grid';
  popout: PurchaseOrder | null = null;
  selectedIds = new Set<number>();

  orders: PurchaseOrder[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'purchaseOrderId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 12;
  totalElements = 0;
  totalPages = 0;

  isOverdue = (row: PurchaseOrder): boolean => Boolean(row?.overdue);

  get allSelected(): boolean {
    return this.orders.length > 0 && this.orders.every((po) => !!po.purchaseOrderId && this.selectedIds.has(po.purchaseOrderId));
  }

  get selectedTotal(): number {
    return this.orders
      .filter((po) => po.purchaseOrderId && this.selectedIds.has(po.purchaseOrderId))
      .reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);
  }

  get pageOpenTotal(): number {
    return this.orders
      .filter((po) => po.status === 'DRAFT' || po.status === 'ISSUED' || po.status === 'PARTIALLY_RECEIVED')
      .reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);
  }

  isSelected(id?: number): boolean { return !!id && this.selectedIds.has(id); }

  toggleOne(id?: number): void {
    if (!id) return;
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleAll(): void {
    if (this.allSelected) {
      this.orders.forEach((po) => po.purchaseOrderId && this.selectedIds.delete(po.purchaseOrderId));
    } else {
      this.orders.forEach((po) => po.purchaseOrderId && this.selectedIds.add(po.purchaseOrderId));
    }
  }

  clearSelection(): void { this.selectedIds.clear(); }

  toneFor(po: PurchaseOrder): string {
    if (po.overdue || po.status === 'CANCELLED') return 'tone-blush';
    switch (po.status) {
      case 'RECEIVED': return 'tone-sage';
      case 'ISSUED': return 'tone-clay';
      case 'PARTIALLY_RECEIVED': return 'tone-mist';
      default: return 'tone-sand';
    }
  }

  stepClass(status: string, idx: number): string {
    if (status === 'CANCELLED') return idx === 0 ? 'fail' : '';
    const map: Record<string, number> = { DRAFT: 0, ISSUED: 1, PARTIALLY_RECEIVED: 2, RECEIVED: 3 };
    const curr = map[status] ?? 0;
    if (idx < curr) return 'done';
    if (idx === curr) return 'curr';
    return '';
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
          this.selectedIds.delete(po.purchaseOrderId!);
          this.load();
        }
      });
    });
  }
}
