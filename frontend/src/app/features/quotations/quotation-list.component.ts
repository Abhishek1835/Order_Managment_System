import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Quotation } from '../../core/models/procurement.models';
import { QuotationService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../shared/components/data-table.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-quotation-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatDialogModule, PageHeaderComponent, DataTableComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Quotations"
      subtitle="Compare supplier bids in a 3D card grid or checklist view."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Quotations' }]">
      <a routerLink="/quotations/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Add Quotation
      </a>
    </app-page-header>

    <!-- HUD Toolbar -->
    <div class="hud-toolbar">
      <div class="hud-search">
        <span class="material-icons-round">search</span>
        <input type="text" [(ngModel)]="search" (ngModelChange)="onSearch($event)" placeholder="Search quote #, supplier, or request #..." />
      </div>

      <select class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="RECEIVED">Received</option>
        <option value="UNDER_REVIEW">Under Review</option>
        <option value="ACCEPTED">Accepted</option>
        <option value="REJECTED">Rejected</option>
        <option value="EXPIRED">Expired</option>
      </select>

      <label class="select-all-chip" *ngIf="quotations.length > 0">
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
        <span>{{ selectedIds.size }} quote{{ selectedIds.size > 1 ? 's' : '' }} checked &middot; Total Value: ₹{{ selectedTotal | number:'1.2-2' }}</span>
      </div>
      <div class="cl-actions">
        <button type="button" class="btn-secondary-soft" (click)="clearSelection()">Clear</button>
      </div>
    </div>

    <!-- 3D CARD GRID VIEW -->
    <ng-container *ngIf="viewMode === 'grid'">
      <div class="grid-3d" *ngIf="!loading && quotations.length > 0">
        <article class="card-3d"
                 *ngFor="let q of quotations"
                 [ngClass]="toneFor(q.status)"
                 [class.checked]="isSelected(q.quotationId)">
          <div class="c3d-head">
            <div class="c3d-check-wrap">
              <input type="checkbox" [checked]="isSelected(q.quotationId)" (change)="toggleOne(q.quotationId)" [attr.aria-label]="'Select ' + q.quotationNumber" />
              <div>
                <span class="c3d-code">{{ q.quotationNumber }}</span>
                <h3 class="c3d-title">{{ q.supplierName }}</h3>
              </div>
            </div>
            <app-status-badge [status]="q.status"></app-status-badge>
          </div>

          <p class="c3d-sub">{{ q.requestNumber }} &middot; {{ q.requisitionItem }}</p>

          <div class="c3d-meta">
            <div><span class="m-label">Quoted Amount</span><span class="c3d-price">₹{{ q.quotedAmount | number:'1.0-0' }}</span></div>
            <div><span class="m-label">Delivery</span><span class="m-val">{{ q.deliveryDays }} days</span></div>
            <div style="grid-column: 1 / -1"><span class="m-label">Valid Until</span><span class="m-val">{{ q.validityDate }}</span></div>
          </div>

          <div class="c3d-foot">
            <button type="button" class="c3d-popbtn" (click)="popout = q">
              <span class="material-icons-round">open_in_new</span> Pop Out
            </button>
            <div class="c3d-actions">
              <a [routerLink]="['/requisitions', q.requisitionId, 'comparison']" class="icon-btn" title="Compare Quotes">
                <span class="material-icons-round">compare_arrows</span>
              </a>
              <a [routerLink]="['/quotations', q.quotationId, 'edit']" class="icon-btn" title="Edit">
                <span class="material-icons-round">edit</span>
              </a>
              <button type="button" class="icon-btn danger" title="Delete"
                      *ngIf="q.status === 'RECEIVED' || q.status === 'REJECTED' || q.status === 'EXPIRED'"
                      (click)="confirmDelete(q)">
                <span class="material-icons-round">delete_outline</span>
              </button>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-grid" *ngIf="!loading && quotations.length === 0">
        <span class="material-icons-round">request_quote</span>
        <h3>No quotations found</h3>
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
        <span>Showing page {{ page + 1 }} of {{ totalPages || 1 }} ({{ totalElements }} quotations)</span>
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
      [rows]="quotations"
      [loading]="loading"
      [searchTerm]="search"
      searchPlaceholder="Search quote #, supplier, or request #..."
      [sortKey]="sortKey"
      [sortDir]="sortDir"
      [page]="page"
      [size]="size"
      [totalElements]="totalElements"
      [totalPages]="totalPages"
      emptyIcon="request_quote"
      emptyTitle="No quotations found"
      (searchChange)="onSearch($event)"
      (sortChange)="onSort($event)"
      (pageChange)="onPage($event)">

      <ng-template let-q>
        <td>
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" [checked]="isSelected(q.quotationId)" (change)="toggleOne(q.quotationId)" style="accent-color:var(--primary)" />
            <strong>{{ q.quotationNumber }}</strong>
          </label>
        </td>
        <td>
          <a [routerLink]="['/requisitions', q.requisitionId, 'comparison']" class="code-link">{{ q.requestNumber }}</a>
          <span class="sub-line muted-text">{{ q.requisitionItem }}</span>
        </td>
        <td>{{ q.supplierName }}</td>
        <td style="text-align:right" class="number-font"><strong>₹{{ q.quotedAmount | number:'1.2-2' }}</strong></td>
        <td style="text-align:right">{{ q.deliveryDays }} days</td>
        <td>{{ q.validityDate }}</td>
        <td><app-status-badge [status]="q.status"></app-status-badge></td>
        <td class="actions-cell">
          <button type="button" class="icon-btn" title="Pop Out Quick View" (click)="popout = q">
            <span class="material-icons-round">open_in_new</span>
          </button>
          <a [routerLink]="['/requisitions', q.requisitionId, 'comparison']" class="icon-btn" title="Compare Quotes">
            <span class="material-icons-round">compare_arrows</span>
          </a>
          <a [routerLink]="['/quotations', q.quotationId, 'edit']" class="icon-btn" title="Edit">
            <span class="material-icons-round">edit</span>
          </a>
          <button type="button" class="icon-btn danger" title="Delete"
                  *ngIf="q.status === 'RECEIVED' || q.status === 'REJECTED' || q.status === 'EXPIRED'"
                  (click)="confirmDelete(q)">
            <span class="material-icons-round">delete_outline</span>
          </button>
        </td>
      </ng-template>
    </app-data-table>

    <!-- 3D POP-OUT QUICK VIEW -->
    <div class="popout-backdrop" *ngIf="popout as q" (click)="popout = null">
      <div class="popout-panel" (click)="$event.stopPropagation()">
        <div class="popout-head">
          <div>
            <span class="c3d-code">{{ q.quotationNumber }}</span>
            <h2 style="margin:2px 0 6px">{{ q.supplierName }}</h2>
            <app-status-badge [status]="q.status"></app-status-badge>
          </div>
          <button type="button" class="popout-close" (click)="popout = null" aria-label="Close quick view">
            <span class="material-icons-round">close</span>
          </button>
        </div>

        <div class="popout-grid">
          <div class="pg-full"><span class="pg-label">Requisition</span><span class="pg-val">{{ q.requestNumber }} &middot; {{ q.requisitionItem }}</span></div>
          <div><span class="pg-label">Quoted Amount</span><span class="pg-val number-font">₹{{ q.quotedAmount | number:'1.2-2' }}</span></div>
          <div><span class="pg-label">Delivery Time</span><span class="pg-val">{{ q.deliveryDays }} days</span></div>
          <div><span class="pg-label">Quotation Date</span><span class="pg-val">{{ q.quotationDate }}</span></div>
          <div><span class="pg-label">Valid Until</span><span class="pg-val">{{ q.validityDate }}</span></div>
        </div>

        <div class="popout-footer">
          <button type="button" class="btn-secondary-soft" (click)="popout = null">Close</button>
          <a [routerLink]="['/quotations', q.quotationId, 'edit']" class="btn-secondary-soft" (click)="popout = null">Edit</a>
          <a [routerLink]="['/requisitions', q.requisitionId, 'comparison']" class="btn-primary-soft" (click)="popout = null">Compare Bids</a>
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
export class QuotationListComponent implements OnInit {
  private readonly service = inject(QuotationService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  columns: TableColumn[] = [
    { key: 'quotationNumber', label: 'Quote #', sortable: true },
    { key: 'requestNumber', label: 'Requisition' },
    { key: 'supplierName', label: 'Supplier' },
    { key: 'quotedAmount', label: 'Amount', sortable: true, align: 'right' },
    { key: 'deliveryDays', label: 'Delivery', sortable: true, align: 'right' },
    { key: 'validityDate', label: 'Valid Until', sortable: true },
    { key: 'status', label: 'Status', sortable: true }
  ];

  viewMode: 'grid' | 'table' = 'grid';
  popout: Quotation | null = null;
  selectedIds = new Set<number>();

  quotations: Quotation[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'quotationId';
  sortDir: 'asc' | 'desc' = 'desc';
  page = 0;
  size = 12;
  totalElements = 0;
  totalPages = 0;

  get allSelected(): boolean {
    return this.quotations.length > 0 && this.quotations.every((q) => !!q.quotationId && this.selectedIds.has(q.quotationId));
  }

  get selectedTotal(): number {
    return this.quotations
      .filter((q) => q.quotationId && this.selectedIds.has(q.quotationId))
      .reduce((sum, q) => sum + Number(q.quotedAmount || 0), 0);
  }

  isSelected(id?: number): boolean { return !!id && this.selectedIds.has(id); }

  toggleOne(id?: number): void {
    if (!id) return;
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  toggleAll(): void {
    if (this.allSelected) {
      this.quotations.forEach((q) => q.quotationId && this.selectedIds.delete(q.quotationId));
    } else {
      this.quotations.forEach((q) => q.quotationId && this.selectedIds.add(q.quotationId));
    }
  }

  clearSelection(): void { this.selectedIds.clear(); }

  toneFor(status: string): string {
    switch (status) {
      case 'ACCEPTED': return 'tone-sage';
      case 'UNDER_REVIEW': return 'tone-clay';
      case 'REJECTED': case 'EXPIRED': return 'tone-blush';
      default: return 'tone-mist';
    }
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
        this.quotations = res.content;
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

  confirmDelete(q: Quotation): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Delete ${q.quotationNumber}?`,
        message: 'Only RECEIVED, REJECTED, or EXPIRED quotations can be deleted.',
        confirmLabel: 'Delete Quotation',
        tone: 'danger'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok || !q.quotationId) return;
      this.service.delete(q.quotationId).subscribe({
        next: () => {
          this.toast.success(`Quotation ${q.quotationNumber} deleted.`);
          this.selectedIds.delete(q.quotationId!);
          this.load();
        }
      });
    });
  }
}
