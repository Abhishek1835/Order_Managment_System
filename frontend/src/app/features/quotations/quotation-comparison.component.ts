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
        <div class="quote-scene"
             *ngFor="let q of comparison.quotations"
             [class.raised]="q.lowestPrice || q.fastestDelivery">
          <div class="quote-flipper" [class.flipped]="flippedIds.has(q.quotationId)">
            <!-- Front Face -->
            <div class="quote-card cream-card quote-face front"
                 [class.accepted-card]="q.status === 'ACCEPTED'">
              <div class="accepted-stamp" *ngIf="stampedId === q.quotationId">ACCEPTED</div>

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
                        class="btn-secondary-soft full-btn flip-btn"
                        [attr.aria-pressed]="flippedIds.has(q.quotationId)"
                        (click)="toggleFlip(q.quotationId)">
                  <span class="material-icons-round">flip</span> View Details
                </button>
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

            <!-- Back Face -->
            <div class="quote-card cream-card quote-face back">
              <div class="badge-row">
                <span class="flag lowest" *ngIf="q.lowestPrice">Lowest Price</span>
                <span class="flag fastest" *ngIf="q.fastestDelivery">Fastest Delivery</span>
              </div>
              <h3>{{ q.quotationNumber }}</h3>
              <dl class="back-details">
                <div><dt>Supplier</dt><dd>{{ q.supplierName }} ({{ q.supplierCode }})</dd></div>
                <div><dt>Quoted Date</dt><dd>{{ q.quotationDate }}</dd></div>
                <div><dt>Valid Until</dt><dd>{{ q.validityDate }}</dd></div>
                <div><dt>Delivery Lead Time</dt><dd>{{ q.deliveryDays }} days</dd></div>
                <div><dt>Status</dt><dd>{{ q.status.replace('_', ' ') }}</dd></div>
              </dl>
              <button type="button"
                      class="btn-secondary-soft full-btn"
                      [attr.aria-pressed]="flippedIds.has(q.quotationId)"
                      (click)="toggleFlip(q.quotationId)">
                <span class="material-icons-round">flip</span> Back to Summary
              </button>
            </div>
          </div>
        </div>
      </div>
    </ng-container>
  `,
  styles: [`
    .meta-strip { display: flex; gap: var(--space-7); flex-wrap: wrap; margin-bottom: var(--space-5); align-items: center; }
    .meta-strip .label { display: block; font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.04em; }
    .meta-strip .val { font-size: var(--text-lg); }
    .compare-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--space-5); perspective: 1100px; }
    .quote-scene { min-height: 310px; transition: transform 220ms var(--ease-out); }
    .quote-scene.raised { transform: translateY(-6px); }
    .quote-scene:hover .quote-flipper:not(.flipped) { transform: rotateX(3deg) rotateY(-3deg) translateY(-2px); }
    .quote-flipper {
      position: relative; width: 100%; height: 100%; min-height: 310px;
      transform-style: preserve-3d;
      transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .quote-flipper.flipped { transform: rotateY(180deg); }
    .quote-face {
      position: absolute; inset: 0; backface-visibility: hidden;
      display: flex; flex-direction: column; gap: 10px;
    }
    .quote-face.back { transform: rotateY(180deg); justify-content: space-between; }
    .quote-card.accepted-card { border-color: var(--accent-sage); box-shadow: 0 8px 28px rgba(157, 181, 155, 0.28); }
    .accepted-stamp {
      position: absolute; top: 18px; right: 16px;
      padding: 4px 12px; border: 2px solid var(--accent-sage-text);
      color: var(--accent-sage-text); border-radius: 6px;
      font-weight: 800; font-size: 12px; letter-spacing: 0.08em;
      transform: rotate(-12deg) scale(1);
      animation: stampIn 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
      pointer-events: none;
    }
    @keyframes stampIn {
      0% { opacity: 0; transform: rotate(-22deg) scale(1.8); }
      70% { opacity: 1; transform: rotate(-10deg) scale(0.95); }
      100% { opacity: 1; transform: rotate(-12deg) scale(1); }
    }
    .badge-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .flag { padding: 3px 10px; border-radius: var(--radius-pill); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
    .flag.lowest { background: var(--accent-sage-soft); color: var(--accent-sage-text); }
    .flag.fastest { background: var(--accent-clay-soft); color: var(--accent-clay-text); }
    .quote-card h3 { font-family: var(--font-display); font-size: var(--text-lg); margin-top: 2px; }
    .code { font-size: var(--text-xs); }
    .amount { font-size: 28px; font-weight: 700; color: var(--text); margin: 4px 0; }
    .quote-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 10px 12px; background: var(--bg); border-radius: var(--radius-input); border: 1px solid var(--border); font-size: var(--text-xs); }
    .quote-meta span { display: block; }
    .back-details { display: flex; flex-direction: column; gap: 8px; margin: 0; font-size: var(--text-xs); }
    .back-details dt { color: var(--text-muted); text-transform: uppercase; font-size: 10px; }
    .back-details dd { margin: 2px 0 0; font-weight: 500; }
    .quote-actions { margin-top: auto; display: flex; flex-direction: column; gap: 6px; }
    .flip-btn { padding: 7px 12px; font-size: 12px; }
    .full-btn { width: 100%; box-sizing: border-box; }
    @media (max-width: 720px) {
      .quote-scene.raised { transform: none; }
      .quote-scene:hover .quote-flipper:not(.flipped) { transform: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .quote-flipper, .quote-scene, .accepted-stamp { transition: none; animation: none; }
    }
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
  flippedIds = new Set<number>();
  stampedId: number | null = null;
  private requisitionId = 0;

  toggleFlip(id: number): void {
    if (this.flippedIds.has(id)) {
      this.flippedIds.delete(id);
    } else {
      this.flippedIds.add(id);
    }
  }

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
          this.stampedId = q.quotationId;
          this.toast.success(`Quotation ${q.quotationNumber} accepted.`);
          this.load();
          setTimeout(() => { if (this.stampedId === q.quotationId) this.stampedId = null; }, 2400);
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
