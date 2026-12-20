import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { QuotationComparisonItem, QuotationComparisonResponse } from '../../core/models/procurement.models';
import { QuotationService, RequisitionService } from '../../core/services/resource.services';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-quotation-comparison',
  standalone: true,
  imports: [CommonModule, RouterLink, MatDialogModule, PageHeaderComponent, StatusBadgeComponent, SkeletonLoaderComponent, EmptyStateComponent],
  template: `
    <app-page-header
      [title]="comparison ? 'Compare Quotes: ' + comparison.requestNumber : 'Quotation Comparison'"
      [subtitle]="comparison ? comparison.itemDescription + ' (Qty ' + comparison.quantity + ')' : ''"
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Requisitions', link: '/requisitions' }, { label: 'Comparison' }]">
      <a *ngIf="comparison" [routerLink]="['/quotations/new']" [queryParams]="{ requisitionId: comparison.requisitionId }" class="btn-primary-soft">
        <span class="material-icons-round">add</span> Add Quote
      </a>
    </app-page-header>

    <div class="cream-card" *ngIf="loading"><app-skeleton-loader [rows]="4"></app-skeleton-loader></div>

    <ng-container *ngIf="!loading && comparison">
      <div class="meta-strip cream-card animate-enter">
        <div>
          <span class="muted-text label">Estimated Budget</span>
          <strong class="number-font val">₹{{ comparison.estimatedPrice | number:'1.2-2' }}</strong>
        </div>
        <div>
          <span class="muted-text label">Requisition Status</span>
          <div style="margin-top:4px"><app-status-badge [status]="comparison.requisitionStatus"></app-status-badge></div>
        </div>
        <div>
          <span class="muted-text label">Quotes Received</span>
          <strong class="number-font val">{{ comparison.quotations.length }}</strong>
        </div>
      </div>

      <app-empty-state *ngIf="comparison.quotations.length === 0"
                       icon="request_quote"
                       title="No quotations yet"
                       message="Add supplier quotations to compare pricing and delivery lead times.">
      </app-empty-state>

      <div class="compare-grid animate-enter" *ngIf="comparison.quotations.length > 0">
        <div class="quote-card cream-card interactive"
             *ngFor="let q of comparison.quotations"
             [class.accepted-card]="q.status === 'ACCEPTED'">
          <div class="badge-row">
            <span class="flag lowest" *ngIf="q.lowestPrice">Lowest Price</span>
            <span class="flag fastest" *ngIf="q.fastestDelivery">Fastest Delivery</span>
            <app-status-badge [status]="q.status"></app-status-badge>
          </div>

          <h3>{{ q.supplierName }}</h3>
          <span class="muted-text code">{{ q.quotationNumber }} • {{ q.supplierCode }}</span>

          <div class="amount number-font">₹{{ q.quotedAmount | number:'1.2-2' }}</div>

          <div class="quote-meta">
            <div><span class="muted-text">Lead Time</span><strong>{{ q.deliveryDays }} days</strong></div>
            <div><span class="muted-text">Valid Until</span><strong>{{ q.validityDate }}</strong></div>
          </div>

          <div class="quote-actions">
            <button type="button"
                    class="btn-sage-soft full-btn"
                    *ngIf="q.status === 'RECEIVED' || q.status === 'UNDER_REVIEW'"
                    (click)="acceptQuote(q)">
              <span class="material-icons-round">check_circle</span> Accept Quote
            </button>
            <a *ngIf="q.status === 'ACCEPTED' && comparison.requisitionStatus === 'APPROVED'"
               [routerLink]="['/purchase-orders/new']"
               [queryParams]="{ requisitionId: comparison.requisitionId, supplierId: q.supplierId, totalAmount: q.quotedAmount }"
               class="btn-primary-soft full-btn">
              <span class="material-icons-round">receipt_long</span> Create Purchase Order
            </a>
          </div>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .meta-strip { display: flex; gap: var(--space-7); flex-wrap: wrap; margin-bottom: var(--space-5); align-items: center; }
    .meta-strip .label { display: block; font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.04em; }
    .meta-strip .val { font-size: var(--text-lg); }
    .compare-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--space-4); }
    .quote-card { display: flex; flex-direction: column; gap: 10px; }
    .quote-card.accepted-card { border-color: var(--accent-sage); box-shadow: 0 8px 28px rgba(157, 181, 155, 0.25); }
    .badge-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .flag { padding: 3px 10px; border-radius: var(--radius-pill); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
    .flag.lowest { background: var(--accent-sage-soft); color: var(--accent-sage-text); }
    .flag.fastest { background: var(--accent-clay-soft); color: var(--accent-clay-text); }
    .quote-card h3 { font-family: var(--font-display); font-size: var(--text-lg); margin-top: 4px; }
    .code { font-size: var(--text-xs); }
    .amount { font-size: 28px; font-weight: 700; color: var(--text); margin: 8px 0; }
    .quote-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 12px; background: var(--bg); border-radius: var(--radius-input); border: 1px solid var(--border); font-size: var(--text-xs); }
    .quote-meta span { display: block; }
    .quote-actions { margin-top: auto; padding-top: 8px; }
    .full-btn { width: 100%; box-sizing: border-box; }
  `]
})
export class QuotationComparisonComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly requisitionService = inject(RequisitionService);
  private readonly quotationService = inject(QuotationService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);

  comparison: QuotationComparisonResponse | null = null;
  loading = true;
  private requisitionId = 0;

  ngOnInit(): void {
    this.requisitionId = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  private load(): void {
    this.loading = true;
    this.requisitionService.getComparison(this.requisitionId).subscribe({
      next: (res) => { this.comparison = res; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  acceptQuote(q: QuotationComparisonItem): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: `Accept ${q.quotationNumber}?`,
        message: `Accepting ${q.supplierName}'s quote of ₹${q.quotedAmount} will automatically reject all competing non-expired quotes for this requisition.`,
        confirmLabel: 'Accept Quotation',
        tone: 'sage'
      }
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.quotationService.accept(q.quotationId).subscribe({
        next: () => {
          this.toast.success(`Quotation ${q.quotationNumber} accepted.`);
          this.load();
          if (this.comparison?.requisitionStatus === 'APPROVED') {
            const createPoRef = this.dialog.open(ConfirmDialogComponent, {
              data: {
                title: 'Create Purchase Order now?',
                message: 'Would you like to open a prefilled Purchase Order using this accepted quotation?',
                confirmLabel: 'Create PO',
                cancelLabel: 'Later',
                tone: 'primary'
              }
            });
            createPoRef.afterClosed().subscribe((go) => {
              if (go) {
                this.router.navigate(['/purchase-orders/new'], {
                  queryParams: {
                    requisitionId: this.requisitionId,
                    supplierId: q.supplierId,
                    totalAmount: q.quotedAmount
                  }
                });
              }
            });
          }
        }
      });
    });
  }
}
