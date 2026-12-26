import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardSummary } from '../../core/models/procurement.models';
import { DashboardService } from '../../core/services/resource.services';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

interface BarItem {
  label: string;
  count: number;
  pct: number;
  color: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, PageHeaderComponent, StatCardComponent, StatusBadgeComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header
      title="Procurement Overview"
      subtitle="Track open requisitions, supplier quotations, and purchase order deliveries."
      [breadcrumbs]="[{ label: 'Dashboard' }]">
      <a routerLink="/requisitions/new" class="btn-secondary-soft">
        <span class="material-icons-round">add_circle_outline</span>
        New Requisition
      </a>
      <a routerLink="/quotations/new" class="btn-secondary-soft">
        <span class="material-icons-round">request_quote</span>
        Add Quotation
      </a>
      <a routerLink="/purchase-orders/new" class="btn-primary-soft">
        <span class="material-icons-round">receipt_long</span>
        Create PO
      </a>
    </app-page-header>

    <div *ngIf="loading" class="kpi-grid">
      <div class="cream-card" *ngFor="let i of [1,2,3,4,5]">
        <app-skeleton-loader [rows]="2" [height]="26"></app-skeleton-loader>
      </div>
    </div>

    <ng-container *ngIf="!loading && summary">
      <section class="workflow-strip animate-enter" aria-label="Procurement workflow">
        <a routerLink="/requisitions" class="wf-card sand">
          <span class="wf-step">01</span>
          <span class="material-icons-round wf-icon">assignment</span>
          <strong>Requisitions</strong>
          <span class="wf-count number-font">{{ summary.openRequisitions }}</span>
          <small>Open requests</small>
        </a>
        <span class="wf-arrow material-icons-round" aria-hidden="true">east</span>
        <a routerLink="/quotations" class="wf-card clay">
          <span class="wf-step">02</span>
          <span class="material-icons-round wf-icon">request_quote</span>
          <strong>Quotations</strong>
          <span class="wf-count number-font">{{ summary.quotationsAwaitingReview }}</span>
          <small>Awaiting review</small>
        </a>
        <span class="wf-arrow material-icons-round" aria-hidden="true">east</span>
        <a routerLink="/purchase-orders" class="wf-card mist">
          <span class="wf-step">03</span>
          <span class="material-icons-round wf-icon">receipt_long</span>
          <strong>Purchase Orders</strong>
          <span class="wf-count number-font">{{ summary.openPurchaseOrders }}</span>
          <small>Open orders</small>
        </a>
        <span class="wf-arrow material-icons-round" aria-hidden="true">east</span>
        <a routerLink="/purchase-orders" class="wf-card sage">
          <span class="wf-step">04</span>
          <span class="material-icons-round wf-icon">local_shipping</span>
          <strong>Deliveries</strong>
          <span class="wf-count number-font">{{ summary.upcomingDeliveries.length }}</span>
          <small>Due next 7 days</small>
        </a>
      </section>

      <section class="kpi-grid animate-enter">
        <app-stat-card
          label="Open Requisitions"
          [value]="summary.openRequisitions"
          icon="assignment"
          accent="sand"
          hint="Draft, submitted & approved">
        </app-stat-card>
        <app-stat-card
          label="Quotations to Review"
          [value]="summary.quotationsAwaitingReview"
          icon="request_quote"
          accent="clay"
          hint="Received & under review">
        </app-stat-card>
        <app-stat-card
          label="Open Purchase Orders"
          [value]="summary.openPurchaseOrders"
          icon="receipt_long"
          accent="mist"
          hint="Draft, issued & partial">
        </app-stat-card>
        <app-stat-card
          label="Outstanding Value"
          [value]="summary.outstandingOrderValue"
          [isCurrency]="true"
          prefix="₹"
          icon="payments"
          accent="sage"
          hint="Across open POs">
        </app-stat-card>
        <app-stat-card
          label="Delayed Orders"
          [value]="summary.delayedOrders"
          icon="schedule"
          accent="blush"
          hint="Past expected delivery">
        </app-stat-card>
      </section>

      <section class="charts-grid animate-enter">
        <div class="cream-card">
          <div class="card-head">
            <h2>Requisitions by Status</h2>
            <a routerLink="/requisitions" class="inline-link">View all</a>
          </div>
          <div class="bar-list">
            <div class="bar-row" *ngFor="let b of reqBars">
              <div class="bar-meta">
                <span>{{ b.label }}</span>
                <strong class="number-font">{{ b.count }}</strong>
              </div>
              <div class="bar-track">
                <div class="bar-fill" [style.width.%]="b.pct" [style.background]="b.color"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="cream-card">
          <div class="card-head">
            <h2>Purchase Orders by Status</h2>
            <a routerLink="/purchase-orders" class="inline-link">View all</a>
          </div>
          <div class="bar-list">
            <div class="bar-row" *ngFor="let b of poBars">
              <div class="bar-meta">
                <span>{{ b.label }}</span>
                <strong class="number-font">{{ b.count }}</strong>
              </div>
              <div class="bar-track">
                <div class="bar-fill" [style.width.%]="b.pct" [style.background]="b.color"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="cream-card">
          <div class="card-head">
            <h2>Quotations by Status</h2>
            <a routerLink="/quotations" class="inline-link">View all</a>
          </div>
          <div class="bar-list">
            <div class="bar-row" *ngFor="let b of qtBars">
              <div class="bar-meta">
                <span>{{ b.label }}</span>
                <strong class="number-font">{{ b.count }}</strong>
              </div>
              <div class="bar-track">
                <div class="bar-fill" [style.width.%]="b.pct" [style.background]="b.color"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="lists-grid animate-enter">
        <div class="cream-card">
          <div class="card-head">
            <h2>Delayed Deliveries</h2>
            <app-status-badge status="DELAYED" [customLabel]="summary.delayedDeliveries.length + ' overdue'"></app-status-badge>
          </div>
          <div *ngIf="summary.delayedDeliveries.length === 0" class="mini-empty">
            All open purchase orders are on schedule.
          </div>
          <div class="delivery-list" *ngIf="summary.delayedDeliveries.length > 0">
            <a *ngFor="let po of summary.delayedDeliveries"
               [routerLink]="['/purchase-orders', po.purchaseOrderId]"
               class="delivery-item overdue-row">
              <div>
                <strong>{{ po.poNumber }}</strong>
                <span class="muted-text sub-line">{{ po.supplierName }}</span>
              </div>
              <div class="right-meta">
                <span class="date-tag late">Due {{ po.expectedDeliveryDate }}</span>
                <strong class="number-font">₹{{ po.totalAmount | number:'1.2-2' }}</strong>
              </div>
            </a>
          </div>
        </div>

        <div class="cream-card">
          <div class="card-head">
            <h2>Upcoming Deliveries (7 Days)</h2>
            <app-status-badge status="ISSUED" [customLabel]="summary.upcomingDeliveries.length + ' due soon'"></app-status-badge>
          </div>
          <div *ngIf="summary.upcomingDeliveries.length === 0" class="mini-empty">
            No deliveries scheduled within the next 7 days.
          </div>
          <div class="delivery-list" *ngIf="summary.upcomingDeliveries.length > 0">
            <a *ngFor="let po of summary.upcomingDeliveries"
               [routerLink]="['/purchase-orders', po.purchaseOrderId]"
               class="delivery-item">
              <div>
                <strong>{{ po.poNumber }}</strong>
                <span class="muted-text sub-line">{{ po.supplierName }}</span>
              </div>
              <div class="right-meta">
                <span class="date-tag">Due {{ po.expectedDeliveryDate }}</span>
                <strong class="number-font">₹{{ po.totalAmount | number:'1.2-2' }}</strong>
              </div>
            </a>
          </div>
        </div>
      </section>

      <section class="cream-card animate-enter recent-section">
        <div class="card-head">
          <h2>Recent Requisitions</h2>
          <a routerLink="/requisitions" class="inline-link">Open Requisitions</a>
        </div>
        <div class="recent-scroll">
          <table class="mini-table">
            <thead>
              <tr>
                <th>Request #</th>
                <th>Item</th>
                <th>Department</th>
                <th>Required</th>
                <th style="text-align:right">Est. Value</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of summary.recentRequisitions" class="stagger-row">
                <td><a [routerLink]="['/requisitions', r.requisitionId]" class="code-link">{{ r.requestNumber }}</a></td>
                <td>{{ r.itemDescription }}</td>
                <td class="muted-text">{{ r.department }}</td>
                <td>{{ r.requiredDate }}</td>
                <td style="text-align:right" class="number-font">₹{{ r.estimatedPrice | number:'1.2-2' }}</td>
                <td><app-status-badge [status]="r.status"></app-status-badge></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </ng-container>
  `,
  styles: [`
    .workflow-strip {
      display: grid;
      grid-template-columns: 1fr auto 1fr auto 1fr auto 1fr;
      align-items: center;
      gap: 10px;
      margin-bottom: var(--space-5);
      perspective: 900px;
    }
    .wf-card {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px 18px;
      border-radius: var(--radius-card);
      background: var(--surface);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-card);
      color: var(--text);
      position: relative;
      transform: rotateX(6deg) translateZ(0);
      transform-style: preserve-3d;
      transition: transform 220ms var(--ease-out), opacity 180ms ease;
    }
    .wf-card:hover {
      transform: rotateX(0deg) translateY(-4px) scale(1.02);
    }
    .wf-card.sand { border-top: 4px solid var(--accent-sand); }
    .wf-card.clay { border-top: 4px solid var(--accent-clay); }
    .wf-card.mist { border-top: 4px solid var(--accent-mist); }
    .wf-card.sage { border-top: 4px solid var(--accent-sage); }
    .wf-step {
      position: absolute;
      top: 10px;
      right: 12px;
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
    }
    .wf-icon {
      font-size: 20px;
      color: var(--primary-hover);
      margin-bottom: 2px;
    }
    .wf-card strong { font-size: var(--text-sm); }
    .wf-count { font-size: 24px; font-weight: 700; line-height: 1.1; }
    .wf-card small { font-size: 11px; color: var(--text-muted); }
    .wf-arrow { color: var(--border-strong); font-size: 20px; }

    @media (max-width: 960px) {
      .workflow-strip { grid-template-columns: repeat(2, 1fr); }
      .wf-arrow { display: none; }
      .wf-card { transform: none; }
      .wf-card:hover { transform: translateY(-2px); }
    }
    @media (max-width: 520px) {
      .workflow-strip { grid-template-columns: 1fr; }
    }
    @media (prefers-reduced-motion: reduce) {
      .wf-card { transform: none; transition: none; }
      .wf-card:hover { transform: none; }
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: var(--space-4);
      margin-bottom: var(--space-5);

      @media (max-width: 1180px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      @media (max-width: 720px) {
        grid-template-columns: 1fr;
      }
    }
    .charts-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--space-4);
      margin-bottom: var(--space-5);

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }
    .lists-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-4);
      margin-bottom: var(--space-5);

      @media (max-width: 900px) {
        grid-template-columns: 1fr;
      }
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--space-4);
      gap: 8px;
    }
    .card-head h2 {
      font-family: var(--font-display);
      font-size: var(--text-lg);
      font-weight: 600;
    }
    .inline-link {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--primary-hover);
    }
    .bar-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .bar-meta {
      display: flex;
      justify-content: space-between;
      font-size: var(--text-xs);
      margin-bottom: 4px;
      color: var(--text-muted);
    }
    .bar-meta strong {
      color: var(--text);
    }
    .bar-track {
      height: 10px;
      background: var(--surface-alt);
      border-radius: var(--radius-pill);
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      border-radius: var(--radius-pill);
      transition: width 600ms var(--ease-out);
    }
    .delivery-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .delivery-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 14px;
      border-radius: var(--radius-input);
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      transition: border-color var(--duration-fast) ease, transform var(--duration-fast) ease;
    }
    .delivery-item:hover {
      border-color: var(--primary);
      transform: translateY(-1px);
    }
    .sub-line {
      display: block;
      font-size: var(--text-xs);
    }
    .right-meta {
      text-align: right;
    }
    .date-tag {
      display: block;
      font-size: var(--text-xs);
      color: var(--text-muted);
    }
    .date-tag.late {
      color: var(--accent-blush-text);
      font-weight: 600;
    }
    .mini-empty {
      padding: var(--space-4);
      color: var(--text-muted);
      font-size: var(--text-sm);
      background: var(--bg);
      border-radius: var(--radius-input);
      text-align: center;
    }
    .recent-scroll {
      overflow-x: auto;
    }
    .mini-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--text-sm);
    }
    .mini-table th {
      text-align: left;
      padding: 10px 12px;
      font-size: var(--text-xs);
      text-transform: uppercase;
      color: var(--text-muted);
      background: var(--surface-alt);
      border-bottom: 1px solid var(--border);
    }
    .mini-table td {
      padding: 12px;
      border-bottom: 1px solid var(--border);
    }
    .mini-table tr:last-child td {
      border-bottom: none;
    }
    .code-link {
      font-weight: 600;
      color: var(--primary-hover);
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  loading = true;
  summary: DashboardSummary | null = null;
  reqBars: BarItem[] = [];
  poBars: BarItem[] = [];
  qtBars: BarItem[] = [];

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary = data;
        this.reqBars = this.toBars(data.requisitionStatusCounts);
        this.poBars = this.toBars(data.purchaseOrderStatusCounts);
        this.qtBars = this.toBars(data.quotationStatusCounts);
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  private toBars(counts: Record<string, number>): BarItem[] {
    const entries = Object.entries(counts || {});
    const max = Math.max(1, ...entries.map(([, v]) => v));
    const colorMap: Record<string, string> = {
      DRAFT: 'var(--accent-sand)',
      SUBMITTED: 'var(--accent-clay)',
      APPROVED: 'var(--accent-sage)',
      ACCEPTED: 'var(--accent-sage)',
      RECEIVED: 'var(--accent-sage)',
      UNDER_REVIEW: 'var(--accent-clay)',
      ISSUED: 'var(--accent-mist)',
      CLOSED: 'var(--accent-mist)',
      PARTIALLY_RECEIVED: 'var(--accent-sand)',
      REJECTED: 'var(--accent-blush)',
      CANCELLED: 'var(--accent-blush)',
      EXPIRED: 'var(--accent-blush)'
    };
    return entries.map(([k, v]) => ({
      label: k.replace(/_/g, ' '),
      count: v,
      pct: Math.round((v / max) * 100),
      color: colorMap[k] || 'var(--primary)'
    }));
  }
}
