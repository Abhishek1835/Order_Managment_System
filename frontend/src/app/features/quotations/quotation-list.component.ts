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
      subtitle="Review supplier bids, compare offers per requisition, and accept winning quotes."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Quotations' }]">
      <a routerLink="/quotations/new" class="btn-primary-soft">
        <span class="material-icons-round">add</span>
        Add Quotation
      </a>
    </app-page-header>

    <app-data-table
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

      <select table-filters class="select-cream filter-select" [(ngModel)]="statusFilter" (ngModelChange)="onFilter()">
        <option value="">All Statuses</option>
        <option value="RECEIVED">Received</option>
        <option value="UNDER_REVIEW">Under Review</option>
        <option value="ACCEPTED">Accepted</option>
        <option value="REJECTED">Rejected</option>
        <option value="EXPIRED">Expired</option>
      </select>

      <ng-template let-q>
        <td><strong>{{ q.quotationNumber }}</strong></td>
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

  quotations: Quotation[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  sortKey = 'quotationId';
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
          this.load();
        }
      });
    });
  }
}
