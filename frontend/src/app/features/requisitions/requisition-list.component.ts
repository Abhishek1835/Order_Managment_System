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
      subtitle="Track requests with 3D workflow cards, checklist pips, and instant pop-out details."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Requisitions' }]">
      <a routerLink="/requisitions/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        New Requisition
      </a>
    </app-page-header>

    <!-- HUD Toolbar -->
    <div class="hud-toolbar">
      <div class="hud-search">
        <span class="material-icons-round">search</span>
        <input type="text" [(ngModel)]="search" (ngModelChange)="onSearch($event)" placeholder="Search request #, item, department, requester..." />
      </div>

      <select class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="SUBMITTED">Submitted</option>
        <option value="APPROVED">Approved</option>
        <option value="REJECTED">Rejected</option>
        <option value="CLOSED">Closed</option>
        <option value="CANCELLED">Cancelled</option>
      </select>

      <label class="select-all-chip" *ngIf="requisitions.length > 0">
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
        <span>{{ selectedIds.size }} requisition{{ selectedIds.size > 1 ? 's' : '' }} checked &middot; Est. Total: ₹{{ selectedTotal | number:'1.2-2' }}</span>
      </div>
      <div class="cl-actions">
        <button type="button" class="btn-secondary-soft" (click)="clearSelection()">Clear</button>
      </div>
    </div>

    <!-- 3D CARD GRID VIEW -->
    <ng-container *ngIf="viewMode === 'grid'">
      <div class="grid-3d" *ngIf="!loading && requisitions.length > 0">
        <article class="card-3d"
                 *ngFor="let r of requisitions"
                 [ngClass]="toneFor(r.status)"
                 [class.checked]="isSelected(r.requisitionId)">
          <div class="c3d-head">
            <div class="c3d-check-wrap">
              <input type="checkbox" [checked]="isSelected(r.requisitionId)" (change)="toggleOne(r.requisitionId)" [attr.aria-label]="'Select ' + r.requestNumber" />
              <div>
                <span class="c3d-code">{{ r.requestNumber }}</span>
                <h3 class="c3d-title">{{ r.itemDescription }}</h3>
              </div>
            </div>
            <app-status-badge [status]="r.status"></app-status-badge>
          </div>

          <!-- Workflow Mini-Checklist Pips -->
          <div class="c3d-steps" [title]="'Workflow: ' + r.status">
            <span class="step-pip" *ngFor="let s of [0,1,2,3]" [ngClass]="stepClass(r.status, s)"></span>
          </div>

          <div class="c3d-meta">
            <div><span class="m-label">Department</span><span class="m-val">{{ r.department }}</span></div>
            <div><span class="m-label">Requested By</span><span class="m-val">{{ r.requestedBy }}</span></div>
            <div><span class="m-label">Required</span><span class="m-val">{{ r.requiredDate }}</span></div>
            <div><span class="m-label">Qty &middot; Est.</span><span class="m-val number-font">{{ r.quantity }} &middot; ₹{{ r.estimatedPrice | number:'1.0-0' }}</span></div>
          </div>

          <div class="c3d-foot">
            <button type="button" class="c3d-popbtn" (click)="popout = r">
              <span class="material-icons-round">open_in_new</span> Pop Out
            </button>
            <div class="c3d-actions">
              <a [routerLink]="['/requisitions', r.requisitionId, 'comparison']" class="icon-btn" title="Compare Quotes" *ngIf="(r.quotationCount || 0) > 0">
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
            </div>
          </div>
        </article>
      </div>

      <div class="empty-grid" *ngIf="!loading && requisitions.length === 0">
        <span class="material-icons-round">assignment</span>
        <h3>No requisitions found</h3>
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
        <span>Showing page {{ page + 1 }} of {{ totalPages || 1 }} ({{ totalElements }} requisitions)</span>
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

      <ng-template let-r>
        <td>
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" [checked]="isSelected(r.requisitionId)" (change)="toggleOne(r.requisitionId)" style="accent-color:var(--primary)" />
            <a [routerLink]="['/requisitions', r.requisitionId]" class="code-link">{{ r.requestNumber }}</a>
          </label>
        </td>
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
          <button type="button" class="icon-btn" title="Pop Out Quick View" (click)="popout = r">
            <span class="material-icons-round">open_in_new</span>
          </button>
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

    <!-- 3D POP-OUT QUICK VIEW -->
    <div class="popout-backdrop" *ngIf="popout as r" (click)="popout = null">
      <div class="popout-panel" (click)="$event.stopPropagation()">
        <div class="popout-head">
          <div>
            <span class="c3d-code">{{ r.requestNumber }}</span>
            <h2 style="margin:2px 0 6px">{{ r.itemDescription }}</h2>
            <app-status-badge [status]="r.status"></app-status-badge>
          </div>
          <button type="button" class="popout-close" (click)="popout = null" aria-label="Close quick view">
            <span class="material-icons-round">close</span>
          </button>
        </div>

        <div class="c3d-steps" style="margin-bottom:8px">
          <span class="step-pip" *ngFor="let s of [0,1,2,3]" [ngClass]="stepClass(r.status, s)"></span>
        </div>

        <div class="popout-grid">
          <div><span class="pg-label">Department</span><span class="pg-val">{{ r.department }}</span></div>
          <div><span class="pg-label">Requested By</span><span class="pg-val">{{ r.requestedBy }}</span></div>
          <div><span class="pg-label">Request Date</span><span class="pg-val">{{ r.requestDate }}</span></div>
          <div><span class="pg-label">Required Date</span><span class="pg-val">{{ r.requiredDate }}</span></div>
          <div><span class="pg-label">Quantity</span><span class="pg-val number-font">{{ r.quantity }}</span></div>
          <div><span class="pg-label">Estimated Price</span><span class="pg-val number-font">₹{{ r.estimatedPrice | number:'1.2-2' }}</span></div>
          <div class="pg-full" *ngIf="r.remarks"><span class="pg-label">Remarks</span><span class="pg-val">{{ r.remarks }}</span></div>
        </div>

        <div class="popout-footer">
          <button type="button" class="btn-secondary-soft" (click)="popout = null">Close</button>
          <a *ngIf="(r.quotationCount || 0) > 0" [routerLink]="['/requisitions', r.requisitionId, 'comparison']" class="btn-secondary-soft" (click)="popout = null">Compare Quotes</a>
          <a [routerLink]="['/requisitions', r.requisitionId]" class="btn-primary-soft" (click)="popout = null">Open Workflow</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .filter-select { width: auto; min-width: 150px; }
    .code-link { font-weight: 600; color: var(--primary); }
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

  viewMode: 'grid' | 'table' = 'grid';
  popout: PurchaseRequisition | null = null;
  selectedIds = new Set<number>();

  requisitions: PurchaseRequisition[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'requisitionId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 12;
  totalElements = 0;
  totalPages = 0;

  get allSelected(): boolean {
    return this.requisitions.length > 0 && this.requisitions.every((r) => !!r.requisitionId && this.selectedIds.has(r.requisitionId));
  }

  get selectedTotal(): number {
    return this.requisitions
      .filter((r) => r.requisitionId && this.selectedIds.has(r.requisitionId))
      .reduce((sum, r) => sum + Number(r.estimatedPrice || 0), 0);
  }

  isSelected(id?: number): boolean { return !!id && this.selectedIds.has(id); }

  toggleOne(id?: number): void {
    if (!id) return;
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleAll(): void {
    if (this.allSelected) {
      this.requisitions.forEach((r) => r.requisitionId && this.selectedIds.delete(r.requisitionId));
    } else {
      this.requisitions.forEach((r) => r.requisitionId && this.selectedIds.add(r.requisitionId));
    }
  }

  clearSelection(): void { this.selectedIds.clear(); }

  toneFor(status: string): string {
    switch (status) {
      case 'APPROVED': case 'CLOSED': return 'tone-sage';
      case 'SUBMITTED': return 'tone-clay';
      case 'REJECTED': case 'CANCELLED': return 'tone-blush';
      default: return 'tone-sand';
    }
  }

  stepClass(status: string, idx: number): string {
    if (status === 'REJECTED' || status === 'CANCELLED') return idx === 0 ? 'fail' : '';
    const map: Record<string, number> = { DRAFT: 0, SUBMITTED: 1, APPROVED: 2, CLOSED: 3 };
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
          this.selectedIds.delete(r.requisitionId!);
          this.load();
        }
      });
    });
  }
}
