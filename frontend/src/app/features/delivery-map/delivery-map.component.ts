import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  effect,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { geoMercator } from 'd3-geo';
import * as THREE from 'three';
import {
  DeliveryMapResponse,
  DeliveryRouteItem,
  StateTotal,
  Supplier
} from '../../core/models/procurement.models';
import { DeliveryMapService, SupplierService } from '../../core/services/resource.services';
import { ThemeService } from '../../core/services/theme.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-delivery-map',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PageHeaderComponent, StatCardComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="Delivery Map"
      subtitle="3D India supply routes across states and receiving plants."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Delivery Map' }]">
      <div class="mode-switch">
        <button type="button" class="switch-btn" [class.active]="mode() === 'sending'" (click)="setMode('sending')">
          Sending from
        </button>
        <button type="button" class="switch-btn" [class.active]="mode() === 'receiving'" (click)="setMode('receiving')">
          Receiving in
        </button>
      </div>
      <button type="button" class="btn-secondary-soft" (click)="toggleViewMode()">
        <span class="material-icons-round">{{ viewMode() === '3d' ? 'table_rows' : 'public' }}</span>
        {{ viewMode() === '3d' ? 'Table View' : '3D Map' }}
      </button>
    </app-page-header>

    <div class="disclaimer-bar">
      <span class="material-icons-round">info_outline</span>
      <span>
        <strong>Estimated positions only:</strong> We do not use live GPS tracking. Parcel positions along arcs are
        estimated from each purchase order's order date and expected delivery date.
      </span>
    </div>

    <section class="summary-grid" *ngIf="data() as d">
      <app-stat-card label="In Transit" [value]="d.summary.inTransit" icon="local_shipping" accent="clay" hint="Issued & partially received"></app-stat-card>
      <app-stat-card label="Received" [value]="d.summary.received" icon="check_circle" accent="sage" hint="Delivered orders"></app-stat-card>
      <app-stat-card label="Overdue" [value]="d.summary.overdue" icon="schedule" accent="blush" hint="Past expected delivery date"></app-stat-card>
    </section>

    <section class="filters-bar cream-card">
      <select class="select-cream f-ctrl" [(ngModel)]="filterStatus" (ngModelChange)="loadData()">
        <option value="">All Statuses</option>
        <option value="DRAFT">Draft</option>
        <option value="ISSUED">Issued</option>
        <option value="PARTIALLY_RECEIVED">Partially Received</option>
        <option value="RECEIVED">Received</option>
        <option value="CANCELLED">Cancelled</option>
      </select>
      <input type="date" class="input-cream f-ctrl" [(ngModel)]="filterFrom" (ngModelChange)="loadData()" aria-label="From date" />
      <input type="date" class="input-cream f-ctrl" [(ngModel)]="filterTo" (ngModelChange)="loadData()" aria-label="To date" />
      <select class="select-cream f-ctrl" [(ngModel)]="filterSupplierId" (ngModelChange)="loadData()">
        <option [ngValue]="null">All Suppliers</option>
        <option *ngFor="let s of suppliers" [ngValue]="s.supplierId">{{ s.companyName }}</option>
      </select>
      <select class="select-cream f-ctrl" [(ngModel)]="filterState" (ngModelChange)="loadData()">
        <option value="">All States</option>
        <option *ngFor="let st of availableStates" [value]="st">{{ st }}</option>
      </select>
      <label class="overdue-chk">
        <input type="checkbox" [(ngModel)]="filterOverdue" (ngModelChange)="loadData()" />
        <span>Overdue only</span>
      </label>
      <button type="button" class="btn-secondary-soft" *ngIf="hasActiveFilters" (click)="clearFilters()">
        <span class="material-icons-round" style="font-size:16px">filter_alt_off</span>
        Clear
      </button>
    </section>

    <!-- 3D Map Workspace -->
    <div class="map-layout" *ngIf="viewMode() === '3d'">
      <div class="canvas-card cream-card" [class.dark-map]="themeService.theme() === 'dark'">
        <div class="map-controls">
          <button type="button" class="ctrl-btn" (click)="rotateBy(-0.24)" title="Rotate left"><span class="material-icons-round">rotate_left</span></button>
          <button type="button" class="ctrl-btn" (click)="rotateBy(0.24)" title="Rotate right"><span class="material-icons-round">rotate_right</span></button>
          <button type="button" class="ctrl-btn" (click)="zoomBy(-2.2)" title="Zoom in"><span class="material-icons-round">zoom_in</span></button>
          <button type="button" class="ctrl-btn" (click)="zoomBy(2.2)" title="Zoom out"><span class="material-icons-round">zoom_out</span></button>
          <button type="button" class="ctrl-btn" (click)="tiltBy(0.14)" title="Tilt up"><span class="material-icons-round">expand_less</span></button>
          <button type="button" class="ctrl-btn" (click)="tiltBy(-0.14)" title="Tilt down"><span class="material-icons-round">expand_more</span></button>
          <button type="button" class="ctrl-btn" [class.active]="autoRotate()" (click)="autoRotate.set(!autoRotate())" title="Toggle auto-orbit">
            <span class="material-icons-round">{{ autoRotate() ? 'pause' : 'play_arrow' }}</span>
          </button>
          <button type="button" class="btn-secondary-soft reset-btn" (click)="resetView()">Reset View</button>
        </div>

        <div class="hover-tip" *ngIf="hoveredState() as hs">
          <strong>{{ hs.state }}</strong>
          <div>Sent: {{ hs.ordersSent }} &bull; Received: {{ hs.ordersReceived }}</div>
          <div>Pending: {{ hs.pendingOrders }} &bull; Overdue: {{ hs.overdueOrders }}</div>
          <div class="tip-val">Value: ₹{{ hs.totalValue | number:'1.0-0' }}</div>
        </div>

        <div class="webgl-fallback" *ngIf="webglUnavailable()">
          <span class="material-icons-round">warning_amber</span>
          <p>WebGL is unavailable in this browser. Showing Table View instead.</p>
          <button type="button" class="btn-primary-soft" (click)="viewMode.set('table')">Open Table View</button>
        </div>

        <div class="three-host" #threeHost></div>

        <div class="legend">
          <span><i class="dot issued"></i>Issued</span>
          <span><i class="dot partial"></i>Partially Received</span>
          <span><i class="dot received"></i>Received</span>
          <span><i class="dot overdue"></i>Overdue</span>
          <span><i class="dot draft"></i>Draft / Cancelled</span>
          <span class="leg-plant"><i class="ring-ico"></i>Receiving Plant</span>
        </div>
      </div>

      <!-- Right Detail Panel -->
      <aside class="side-panel cream-card">
        <ng-container *ngIf="selectedRoute() as r; else stateOrDefault">
          <div class="panel-head">
            <h3>{{ r.poNumber }}</h3>
            <button type="button" class="icon-close" (click)="clearSelectedRoute()">&times;</button>
          </div>
          <app-status-badge [status]="r.overdue ? 'OVERDUE' : r.status"></app-status-badge>
          <div class="est-track">
            <div class="est-head">
              <span>Date-estimated progress</span>
              <strong>{{ (r.estimatedProgress * 100) | number:'1.0-0' }}%</strong>
            </div>
            <div class="est-bar">
              <div class="est-fill" [ngClass]="routeColorClass(r)" [style.width.%]="r.estimatedProgress * 100"></div>
            </div>
          </div>
          <dl class="detail-dl">
            <div><dt>Supplier</dt><dd>{{ r.supplierName }}</dd></div>
            <div><dt>Item &amp; Qty</dt><dd>{{ r.itemDescription }} (Qty {{ r.quantity }})</dd></div>
            <div><dt>Amount</dt><dd class="number-font"><strong>₹{{ r.totalAmount | number:'1.2-2' }}</strong></dd></div>
            <div><dt>From &rarr; To</dt><dd>{{ r.fromCity }}, {{ r.fromState }} &rarr; {{ r.toSiteName }} ({{ r.toCity }}, {{ r.toState }})</dd></div>
            <div><dt>Order / Expected Date</dt><dd>{{ r.orderDate }} &rarr; {{ r.expectedDeliveryDate }}</dd></div>
          </dl>
          <a [routerLink]="['/purchase-orders', r.purchaseOrderId]" class="btn-primary-soft full-btn">Open Purchase Order</a>
        </ng-container>

        <ng-template #stateOrDefault>
          <ng-container *ngIf="selectedState() as st; else routeListTpl">
            <div class="panel-head">
              <h3>{{ st.state }}</h3>
              <button type="button" class="icon-close" (click)="selectedState.set(null)">&times;</button>
            </div>
            <div class="state-stats">
              <div><span>Sent</span><strong>{{ st.ordersSent }}</strong></div>
              <div><span>Received</span><strong>{{ st.ordersReceived }}</strong></div>
              <div><span>Pending</span><strong>{{ st.pendingOrders }}</strong></div>
              <div><span>Overdue</span><strong>{{ st.overdueOrders }}</strong></div>
            </div>
            <div class="route-list">
              <button type="button" class="route-item" *ngFor="let r of stateRoutes()" (click)="focusRoute(r)">
                <strong>{{ r.poNumber }}</strong>
                <span>{{ r.fromCity }} &rarr; {{ r.toCity }}</span>
                <small>₹{{ r.totalAmount | number:'1.0-0' }}</small>
              </button>
            </div>
          </ng-container>
        </ng-template>

        <ng-template #routeListTpl>
          <h3>Routes ({{ filteredPanelRoutes().length }})</h3>
          <input type="text" class="input-cream route-search" [(ngModel)]="routeSearch" placeholder="Search PO, city or supplier..." />
          <p class="muted-text helper">Click a state or glowing arc to inspect, or pick a route below.</p>
          <div class="route-list">
            <button type="button" class="route-item" *ngFor="let r of filteredPanelRoutes()" (click)="focusRoute(r)">
              <div class="ri-top">
                <strong>{{ r.poNumber }}</strong>
                <span class="ri-dot" [ngClass]="routeColorClass(r)"></span>
              </div>
              <span>{{ r.fromCity }} &rarr; {{ r.toCity }}</span>
              <small>{{ r.supplierName }} &bull; ₹{{ r.totalAmount | number:'1.0-0' }}</small>
            </button>
          </div>
        </ng-template>
      </aside>
    </div>

    <!-- Table View / Fallback -->
    <div class="cream-card table-card" *ngIf="viewMode() === 'table'">
      <div class="table-scroll">
        <table class="flat-table">
          <thead>
            <tr>
              <th>PO #</th>
              <th>Supplier</th>
              <th>From</th>
              <th>To Plant</th>
              <th>Item (Qty)</th>
              <th style="text-align:right">Amount</th>
              <th>Expected</th>
              <th>Est. %</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of data()?.routes || []" [class.overdue-row]="r.overdue">
              <td><a [routerLink]="['/purchase-orders', r.purchaseOrderId]" class="po-link">{{ r.poNumber }}</a></td>
              <td>{{ r.supplierName }}</td>
              <td>{{ r.fromCity }}, {{ r.fromState }}</td>
              <td>{{ r.toSiteName }} ({{ r.toCity }})</td>
              <td>{{ r.itemDescription }} ({{ r.quantity }})</td>
              <td style="text-align:right" class="number-font">₹{{ r.totalAmount | number:'1.2-2' }}</td>
              <td>{{ r.expectedDeliveryDate }}</td>
              <td>{{ (r.estimatedProgress * 100) | number:'1.0-0' }}%</td>
              <td><app-status-badge [status]="r.overdue ? 'OVERDUE' : r.status"></app-status-badge></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <footer class="geo-attribution">
      Boundary data: <code>udit-001/india-maps-data</code> (Survey of India–aligned state &amp; UT boundaries, MIT License),
      stored locally in <code>public/geo/india-states.geojson</code>.
    </footer>
  `,
  styles: [`
    .mode-switch { display: inline-flex; background: var(--surface-alt); border: 1px solid var(--border); border-radius: var(--radius-pill); padding: 3px; }
    .switch-btn { border: none; background: transparent; color: var(--text-muted); padding: 7px 14px; border-radius: var(--radius-pill); font-size: 14px; font-weight: 600; cursor: pointer; }
    .switch-btn.active { background: var(--primary); color: var(--text-inverse); }

    .disclaimer-bar {
      display: flex; align-items: center; gap: 10px;
      padding: 12px 16px; margin-bottom: var(--space-4);
      border-radius: var(--radius-input);
      background: var(--accent-sand-soft); border: 1px solid var(--accent-sand);
      color: var(--text); font-size: 14px;
    }
    .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-4); margin-bottom: var(--space-4); }
    @media (max-width: 720px) { .summary-grid { grid-template-columns: 1fr; } }

    .filters-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 14px 16px; margin-bottom: var(--space-4); }
    .f-ctrl { width: auto; min-width: 150px; flex: 1; }
    .overdue-chk { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .overdue-chk input { width: 16px; height: 16px; accent-color: var(--primary); }

    .map-layout { display: grid; grid-template-columns: 1fr 340px; gap: var(--space-4); align-items: stretch; }
    @media (max-width: 1100px) { .map-layout { grid-template-columns: 1fr; } }

    .canvas-card {
      position: relative; padding: 0; overflow: hidden; min-height: 580px;
      display: flex; flex-direction: column;
      background: radial-gradient(circle at 50% 42%, #FAF4E9 0%, #ECE2D2 100%);
      transition: background 260ms ease;
    }
    .canvas-card.dark-map {
      background: radial-gradient(circle at 50% 42%, #13251F 0%, #0A1310 72%, #070D0B 100%);
    }
    .three-host { flex: 1; width: 100%; min-height: 530px; cursor: grab; }
    .three-host:active { cursor: grabbing; }

    .map-controls { position: absolute; top: 12px; left: 12px; display: flex; gap: 6px; flex-wrap: wrap; z-index: 4; }
    .ctrl-btn {
      width: 38px; height: 38px; border-radius: 10px;
      border: 1px solid var(--border-strong); background: var(--surface-panel);
      color: var(--text); display: flex; align-items: center; justify-content: center;
      cursor: pointer; backdrop-filter: blur(8px); transition: border-color 160ms ease, background 160ms ease;
    }
    .ctrl-btn:hover { background: var(--surface-hover); border-color: var(--primary); }
    .ctrl-btn.active { background: var(--primary); color: var(--text-inverse); border-color: var(--primary); }
    .reset-btn { padding: 6px 12px; font-size: 13px; color: var(--text); background: var(--surface-panel); }

    .hover-tip {
      position: absolute; top: 12px; right: 12px; z-index: 4;
      background: var(--surface-panel); border: 1px solid var(--primary);
      color: var(--text); backdrop-filter: blur(10px);
      border-radius: 12px; padding: 11px 15px; font-size: 13.5px; box-shadow: var(--shadow-dialog);
      pointer-events: none; line-height: 1.45;
    }
    .hover-tip strong { display: block; color: var(--primary); margin-bottom: 3px; font-family: var(--font-display); font-size: 15px; }
    .tip-val { margin-top: 3px; font-weight: 700; color: var(--accent-sage-text); }

    .legend {
      display: flex; gap: 16px; flex-wrap: wrap; align-items: center; padding: 10px 16px;
      background: var(--surface); border-top: 1px solid var(--border); font-size: 13.5px; color: var(--text);
    }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .dot.issued, .ri-dot.issued { background: #F5A55C; }
    .dot.partial, .ri-dot.partial { background: #8CB3B0; }
    .dot.received, .ri-dot.received { background: #7FE0B8; }
    .dot.overdue, .ri-dot.overdue { background: #F08A7E; }
    .dot.draft, .ri-dot.draft { background: #9C948A; }
    .leg-plant { margin-left: auto; }
    .ring-ico { width: 11px; height: 11px; border-radius: 50%; border: 2px solid var(--accent-sage); display: inline-block; }

    .est-track { margin: 10px 0 4px; padding: 10px 12px; border-radius: 10px; background: var(--surface-alt); border: 1px solid var(--border); }
    .est-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 6px; color: var(--text-muted); }
    .est-head strong { color: var(--text); }
    .est-bar { height: 7px; border-radius: 999px; background: var(--border-strong); overflow: hidden; }
    .est-fill { height: 100%; border-radius: 999px; background: var(--primary); transition: width 320ms ease; }
    .est-fill.received { background: var(--accent-sage); }
    .est-fill.overdue { background: var(--accent-blush); }
    .est-fill.partial { background: var(--accent-mist); }
    .route-search { margin-bottom: 2px; font-size: 13px; padding: 8px 12px; }

    .webgl-fallback {
      position: absolute; inset: 0; z-index: 5; background: var(--surface);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; text-align: center; padding: 24px;
    }

    .side-panel { display: flex; flex-direction: column; gap: 12px; max-height: 540px; overflow-y: auto; }
    .panel-head { display: flex; justify-content: space-between; align-items: center; }
    .panel-head h3 { font-family: var(--font-display); font-size: 20px; margin: 0; }
    .icon-close { border: none; background: transparent; font-size: 24px; cursor: pointer; color: var(--text-muted); }
    .detail-dl { display: flex; flex-direction: column; gap: 10px; margin: 6px 0; font-size: 14px; }
    .detail-dl dt { font-size: 12px; text-transform: uppercase; color: var(--text-muted); font-weight: 600; }
    .detail-dl dd { margin: 2px 0 0; }
    .full-btn { width: 100%; box-sizing: border-box; text-align: center; }

    .state-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .state-stats div { background: var(--surface-alt); border: 1px solid var(--border-strong); border-radius: 10px; padding: 10px; color: var(--text); }
    .state-stats span { display: block; font-size: 12px; color: var(--text-muted); }
    .state-stats strong { font-size: 20px; font-family: var(--font-display); color: var(--text); }

    .route-list { display: flex; flex-direction: column; gap: 8px; }
    .route-item {
      text-align: left; padding: 10px 12px; border-radius: 10px;
      border: 1px solid var(--border-strong); background: var(--surface-alt); color: var(--text);
      cursor: pointer; display: flex; flex-direction: column; gap: 2px; font-size: 14px;
      transition: border-color 160ms ease, background 160ms ease, transform 160ms ease;
    }
    .route-item:hover { border-color: var(--primary); background: var(--surface-hover); transform: translateX(2px); }
    .ri-top { display: flex; justify-content: space-between; align-items: center; }
    .ri-dot { width: 9px; height: 9px; border-radius: 50%; }
    .route-item small { color: var(--text-muted); font-size: 12.5px; }
    .helper { font-size: 13.5px; margin: 0; color: var(--text-muted); }

    .table-scroll { overflow-x: auto; }
    .flat-table { width: 100%; border-collapse: collapse; font-size: 14px; color: var(--text); }
    .flat-table th { text-align: left; padding: 12px; background: var(--surface-alt); border-bottom: 1px solid var(--border-strong); color: var(--text-muted); }
    .flat-table td { padding: 12px; border-bottom: 1px solid var(--border); color: var(--text); }
    .po-link { font-weight: 600; color: var(--primary); }
    .geo-attribution { margin-top: 14px; font-size: 13px; color: var(--text-muted); }
    .geo-attribution code { color: var(--text); background: var(--surface-alt); padding: 1px 6px; border-radius: 5px; border: 1px solid var(--border); }
  `]
})
export class DeliveryMapComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('threeHost') threeHost?: ElementRef<HTMLDivElement>;

  private readonly mapService = inject(DeliveryMapService);
  private readonly supplierService = inject(SupplierService);
  readonly themeService = inject(ThemeService);

  readonly mode = signal<'sending' | 'receiving'>('sending');
  readonly viewMode = signal<'3d' | 'table'>('3d');
  readonly autoRotate = signal(false);
  readonly data = signal<DeliveryMapResponse | null>(null);
  readonly hoveredState = signal<StateTotal | null>(null);
  readonly selectedState = signal<StateTotal | null>(null);
  readonly selectedRoute = signal<DeliveryRouteItem | null>(null);
  readonly webglUnavailable = signal(false);

  suppliers: Supplier[] = [];
  availableStates: string[] = [];
  filterStatus = '';
  filterFrom = '';
  filterTo = '';
  filterSupplierId: number | null = null;
  filterState = '';
  filterOverdue = false;
  routeSearch = '';

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private mapGroup?: THREE.Group;
  private routeGroup?: THREE.Group;
  private plantGroup?: THREE.Group;
  private gridHelper?: THREE.GridHelper;
  private stateMeshes: Map<string, THREE.Mesh[]> = new Map();
  private stateEdges: THREE.LineSegments[] = [];
  private plantRings: THREE.Mesh[] = [];
  private flowPulses: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; speed: number; phase: number }> = [];
  private routeHitObjects: THREE.Object3D[] = [];
  private parcelAnimations: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; baseT: number; poId: number }> = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private rafId: number | null = null;
  private resizeObs?: ResizeObserver;
  private geoFeatures: any[] = [];
  private projection = geoMercator().center([82.8, 22.4]).scale(22).translate([0, 0]);
  private rotZ = 0;
  private targetRotZ = 0;
  private tiltX = 0.56;
  private targetTiltX = 0.56;
  private camDist = 22.5;
  private targetCamDist = 22.5;
  private hoveredName: string | null = null;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private disposed = false;

  constructor() {
    effect(() => {
      // Re-color 3D scene cleanly whenever Light/Dark theme toggles
      this.themeService.theme();
      this.updateGridTheme();
      this.rebuildStateHeights();
      this.rebuildRoutes();
    });
  }

  get hasActiveFilters(): boolean {
    return !!(this.filterStatus || this.filterFrom || this.filterTo || this.filterSupplierId || this.filterState || this.filterOverdue);
  }

  clearFilters(): void {
    this.filterStatus = '';
    this.filterFrom = '';
    this.filterTo = '';
    this.filterSupplierId = null;
    this.filterState = '';
    this.filterOverdue = false;
    this.loadData();
  }

  filteredPanelRoutes(): DeliveryRouteItem[] {
    const routes = this.data()?.routes || [];
    const q = this.routeSearch.trim().toLowerCase();
    if (!q) return routes;
    return routes.filter((r) =>
      r.poNumber.toLowerCase().includes(q) ||
      r.supplierName.toLowerCase().includes(q) ||
      r.fromCity.toLowerCase().includes(q) ||
      r.toCity.toLowerCase().includes(q)
    );
  }

  focusRoute(r: DeliveryRouteItem): void {
    this.selectedRoute.set(r);
    this.targetCamDist = 16.5;
    this.targetTiltX = 0.68;
    this.rebuildRoutes();
  }

  clearSelectedRoute(): void {
    this.selectedRoute.set(null);
    this.rebuildRoutes();
  }

  ngOnInit(): void {
    this.supplierService.list({ size: 100 }).subscribe({
      next: (res) => { this.suppliers = res.content; }
    });
    this.loadData();
  }

  async ngAfterViewInit(): Promise<void> {
    if (this.viewMode() === '3d') {
      await this.initThree();
    }
  }

  stateRoutes(): DeliveryRouteItem[] {
    const st = this.selectedState();
    const d = this.data();
    if (!st || !d) return [];
    return d.routes.filter((r) =>
      this.mode() === 'sending' ? r.fromState === st.state : r.toState === st.state
    );
  }

  setMode(m: 'sending' | 'receiving'): void {
    this.mode.set(m);
    this.selectedState.set(null);
    this.rebuildStateHeights();
  }

  toggleViewMode(): void {
    const next = this.viewMode() === '3d' ? 'table' : '3d';
    this.viewMode.set(next);
    if (next === '3d') {
      setTimeout(() => this.initThree(), 40);
    } else {
      this.disposeThree();
    }
  }

  loadData(): void {
    this.mapService.getMapData({
      status: this.filterStatus,
      from: this.filterFrom,
      to: this.filterTo,
      supplierId: this.filterSupplierId,
      state: this.filterState,
      overdueOnly: this.filterOverdue
    }).subscribe({
      next: (res) => {
        this.data.set(res);
        const set = new Set<string>();
        res.sendingTotals.forEach((s) => set.add(s.state));
        res.receivingTotals.forEach((s) => set.add(s.state));
        this.availableStates = [...set].sort();
        this.rebuildStateHeights();
        this.rebuildRoutes();
      }
    });
  }

  routeColorClass(r: DeliveryRouteItem): string {
    if (r.overdue) return 'overdue';
    if (r.status === 'RECEIVED') return 'received';
    if (r.status === 'PARTIALLY_RECEIVED') return 'partial';
    if (r.status === 'ISSUED') return 'issued';
    return 'draft';
  }

  rotateBy(delta: number): void { this.targetRotZ += delta; }
  zoomBy(delta: number): void { this.targetCamDist = Math.max(9.5, Math.min(38, this.targetCamDist + delta)); }
  tiltBy(delta: number): void { this.targetTiltX = Math.max(0.18, Math.min(1.25, this.targetTiltX + delta)); }
  resetView(): void {
    this.targetRotZ = 0;
    this.targetTiltX = 0.56;
    this.targetCamDist = 22.5;
    this.autoRotate.set(false);
    this.selectedState.set(null);
    this.selectedRoute.set(null);
    this.rebuildRoutes();
  }

  private applyCamera(): void {
    if (!this.mapGroup || !this.camera) return;
    this.mapGroup.rotation.z = this.rotZ;
    this.camera.position.set(0, -Math.sin(this.tiltX) * this.camDist, Math.cos(this.tiltX) * this.camDist);
    this.camera.lookAt(0, 0, 0.55);
  }

  private updateGridTheme(): void {
    if (!this.gridHelper || !this.scene) return;
    const isDark = this.themeService.theme() === 'dark';
    this.scene.remove(this.gridHelper);
    this.gridHelper.geometry.dispose();
    if (Array.isArray(this.gridHelper.material)) this.gridHelper.material.forEach((m) => m.dispose());
    else this.gridHelper.material.dispose();
    const g = new THREE.GridHelper(32, 24, isDark ? 0x26443a : 0xd8cbb6, isDark ? 0x152721 : 0xe8dfd0);
    g.rotation.x = Math.PI / 2;
    g.position.z = -0.18;
    this.scene.add(g);
    this.gridHelper = g;
  }

  private async initThree(): Promise<void> {
    const el = this.threeHost?.nativeElement;
    if (!el || this.renderer || this.disposed) return;

    const testCanvas = document.createElement('canvas');
    if (!testCanvas.getContext('webgl2') && !testCanvas.getContext('webgl')) {
      this.webglUnavailable.set(true);
      this.viewMode.set('table');
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = Math.max(el.clientWidth, 400);
    const height = Math.max(el.clientHeight, 530);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.appendChild(renderer.domElement);

    // Rich 3-point + hemisphere studio lighting
    scene.add(new THREE.HemisphereLight(0xf6efe2, 0x12221c, 0.95));
    const key = new THREE.DirectionalLight(0xffe7c7, 1.05);
    key.position.set(14, -12, 26);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fe0b8, 0.65);
    rim.position.set(-16, 14, 14);
    scene.add(rim);

    const mapGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    const plantGroup = new THREE.Group();
    mapGroup.add(routeGroup);
    mapGroup.add(plantGroup);
    scene.add(mapGroup);

    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.mapGroup = mapGroup;
    this.routeGroup = routeGroup;
    this.plantGroup = plantGroup;
    this.updateGridTheme();
    this.applyCamera();

    const res = await fetch('/geo/india-states.geojson');
    if (this.disposed) return;
    const geo = await res.json();
    this.geoFeatures = geo.features || [];

    this.stateMeshes.clear();
    this.stateEdges = [];
    for (const feat of this.geoFeatures) {
      const name: string = feat.properties?.st_nm || feat.properties?.name || 'Unknown';
      const meshes: THREE.Mesh[] = [];
      const polys = feat.geometry.type === 'Polygon' ? [feat.geometry.coordinates] : feat.geometry.coordinates;
      for (const poly of polys) {
        const outer = poly[0];
        if (!outer || outer.length < 3) continue;
        const shape = new THREE.Shape();
        outer.forEach((c: [number, number], i: number) => {
          const p = this.projection(c);
          if (!p) return;
          if (i === 0) shape.moveTo(p[0], -p[1]);
          else shape.lineTo(p[0], -p[1]);
        });
        const g = new THREE.ExtrudeGeometry(shape, {
          depth: 0.28,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.025,
          bevelSegments: 1
        });
        const mat = new THREE.MeshStandardMaterial({
          color: 0x1e352d,
          roughness: 0.52,
          metalness: 0.14
        });
        const m = new THREE.Mesh(g, mat);
        m.userData = { stateName: name };
        mapGroup.add(m);
        meshes.push(m);

        // Crisp illuminated state border outline
        const edgesGeo = new THREE.EdgesGeometry(g, 28);
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x5ea38b, transparent: true, opacity: 0.55 });
        const line = new THREE.LineSegments(edgesGeo, edgeMat);
        m.add(line);
        this.stateEdges.push(line);
      }
      this.stateMeshes.set(name, meshes);
    }

    this.rebuildStateHeights();
    this.rebuildRoutes();

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', (e) => { this.dragging = true; this.autoRotate.set(false); this.lastX = e.clientX; this.lastY = e.clientY; });
    canvas.addEventListener('pointerup', () => { this.dragging = false; });
    canvas.addEventListener('pointerleave', () => { this.dragging = false; this.hoveredName = null; this.hoveredState.set(null); this.rebuildStateHeights(); });
    canvas.addEventListener('pointermove', (e) => this.onPointerMove(e, canvas));
    canvas.addEventListener('click', (e) => this.onClick(e, canvas));
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomBy(e.deltaY > 0 ? 1.5 : -1.5); }, { passive: false });

    this.resizeObs = new ResizeObserver(() => {
      if (!this.renderer || !this.camera || !el) return;
      const w = Math.max(el.clientWidth, 320);
      const h = Math.max(el.clientHeight, 400);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });
    this.resizeObs.observe(el);

    let tick = 0;
    const animate = () => {
      if (this.disposed || !this.renderer || !this.scene || !this.camera) return;
      this.rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      if (this.autoRotate() && !reduced && !this.dragging) {
        this.targetRotZ += 0.0032;
      }
      // Smooth damped camera transitions
      this.rotZ += (this.targetRotZ - this.rotZ) * 0.1;
      this.tiltX += (this.targetTiltX - this.tiltX) * 0.1;
      this.camDist += (this.targetCamDist - this.camDist) * 0.1;
      this.applyCamera();

      if (!reduced) {
        tick += 0.018;
        // Gentle oscillating parcels along date-estimated progress (not GPS)
        for (const p of this.parcelAnimations) {
          const drift = Math.sin(tick + p.poId) * 0.035;
          const t = Math.max(0.05, Math.min(0.95, p.baseT + drift));
          const pos = p.curve.getPoint(t);
          p.mesh.position.copy(pos);
          p.mesh.rotation.y += 0.02;
          p.mesh.rotation.x += 0.01;
        }
        // Pulsing beacon rings on Receiving Plants
        for (let i = 0; i < this.plantRings.length; i++) {
          const ring = this.plantRings[i];
          const phase = (tick * 0.6 + i * 0.45) % 1;
          const s = 0.6 + phase * 1.9;
          ring.scale.set(s, s, 1);
          (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.78;
        }
        // Flowing directional energy pulses along arcs (origin -> plant)
        for (const fp of this.flowPulses) {
          const u = (tick * fp.speed + fp.phase) % 1;
          fp.mesh.position.copy(fp.curve.getPoint(u));
        }
      }
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  private rebuildStateHeights(): void {
    const d = this.data();
    const isDark = this.themeService.theme() === 'dark';
    const list = this.mode() === 'sending' ? (d?.sendingTotals || []) : (d?.receivingTotals || []);
    const byName = new Map(list.map((s) => [s.state.toLowerCase(), s]));
    const maxVal = Math.max(1, ...list.map((s) => Number(s.totalValue)));
    const edgeColor = isDark ? 0x5ea38b : 0xb5a48b;

    for (const edge of this.stateEdges) {
      const em = edge.material as THREE.LineBasicMaterial;
      em.color.setHex(edgeColor);
      em.opacity = isDark ? 0.58 : 0.42;
    }

    for (const [name, meshes] of this.stateMeshes.entries()) {
      const st = byName.get(name.toLowerCase());
      const isHover = this.hoveredName?.toLowerCase() === name.toLowerCase();
      const ratio = st ? Math.min(1, Number(st.totalValue) / maxVal) : 0;
      const scaleZ = (st ? 1.0 + ratio * 3.6 : 0.72) + (isHover ? 0.45 : 0);

      let color: number;
      if (isDark) {
        color = st
          ? (st.overdueOrders > 0 ? 0xc85a4d : this.mode() === 'sending' ? 0xc98345 : 0x39a882)
          : 0x223d33;
      } else {
        color = st
          ? (st.overdueOrders > 0 ? 0xe6b7a9 : this.mode() === 'sending' ? 0xd9a27e : 0x9db59b)
          : 0xe8dfd0;
      }

      for (const m of meshes) {
        m.scale.z = scaleZ;
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.color.setHex(color);
        mat.emissive.setHex(isHover ? (isDark ? 0xf5a55c : 0xa66e3e) : (isDark && st ? color : 0x000000));
        mat.emissiveIntensity = isHover ? 0.48 : (isDark && st ? 0.14 : 0);
      }
    }
  }

  private createCityLabel(text: string, isPlant: boolean): THREE.Sprite {
    const isDark = this.themeService.theme() === 'dark';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = '600 26px Inter, system-ui, sans-serif';
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 34;
    const h = 44;
    canvas.width = w;
    canvas.height = h;
    ctx.font = font;

    // Pill background
    const r = h / 2;
    ctx.fillStyle = isDark
      ? (isPlant ? 'rgba(18, 42, 34, 0.92)' : 'rgba(28, 36, 33, 0.88)')
      : (isPlant ? 'rgba(255, 253, 249, 0.96)' : 'rgba(245, 238, 226, 0.92)');
    ctx.strokeStyle = isPlant
      ? (isDark ? '#7FE0B8' : '#4A6A47')
      : (isDark ? '#F5A55C' : '#A66E3E');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(w - r, 2);
    ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
    ctx.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
    ctx.lineTo(r, h - 2);
    ctx.quadraticCurveTo(2, h - 2, 2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Label text
    ctx.fillStyle = isDark ? '#F4F1EA' : '#2E2720';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(w / 72, h / 72, 1);
    sprite.renderOrder = 20;
    return sprite;
  }

  private rebuildRoutes(): void {
    if (!this.routeGroup || !this.plantGroup) return;
    for (const grp of [this.routeGroup, this.plantGroup]) {
      while (grp.children.length > 0) {
        const child = grp.children.pop()!;
        if (child instanceof THREE.Sprite) {
          child.material.map?.dispose();
          child.material.dispose();
        } else if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
          else child.material?.dispose();
        }
      }
    }
    this.routeHitObjects = [];
    this.parcelAnimations = [];
    this.plantRings = [];
    this.flowPulses = [];

    const isDark = this.themeService.theme() === 'dark';
    const routes = this.data()?.routes || [];
    const selId = this.selectedRoute()?.purchaseOrderId ?? null;
    const seenPlants = new Set<string>();
    const seenOrigins = new Set<string>();

    for (const r of routes) {
      const p1 = this.projection([r.fromLng, r.fromLat]);
      const p2 = this.projection([r.toLng, r.toLat]);
      if (!p1 || !p2) continue;

      const isSelected = selId !== null && r.purchaseOrderId === selId;
      const dimmed = selId !== null && !isSelected;

      const color = r.overdue
        ? 0xf08a7e
        : r.status === 'RECEIVED'
          ? 0x7fe0b8
          : r.status === 'PARTIALLY_RECEIVED'
            ? 0x8cb3b0
            : r.status === 'ISSUED'
              ? 0xf5a55c
              : 0x9c948a;

      const start = new THREE.Vector3(p1[0], -p1[1], 0.85);
      const end = new THREE.Vector3(p2[0], -p2[1], 0.85);
      const mid = start.clone().lerp(end, 0.5);
      mid.z = 1.9 + start.distanceTo(end) * 0.36;

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

      // Smooth glowing 3D Tube arc instead of thin line
      const tubeGeo = new THREE.TubeGeometry(curve, 36, isSelected ? 0.095 : 0.052, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: isSelected ? 0.85 : isDark ? 0.45 : 0.18,
        transparent: true,
        opacity: dimmed ? 0.18 : 0.92
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.userData = { route: r };
      this.routeGroup.add(tube);
      this.routeHitObjects.push(tube);

      // Origin beacon dot
      const originDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: dimmed ? 0.25 : 0.95 })
      );
      originDot.position.copy(start);
      this.routeGroup.add(originDot);

      // Animated directional energy pulse gliding along arc
      if (!dimmed) {
        const pulse = new THREE.Mesh(
          new THREE.SphereGeometry(isSelected ? 0.14 : 0.09, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
        );
        pulse.position.copy(start);
        this.routeGroup.add(pulse);
        this.flowPulses.push({ curve, mesh: pulse, speed: isSelected ? 0.32 : 0.22, phase: (r.purchaseOrderId * 0.27) % 1 });
      }

      // Label top unique origin supplier cities cleanly
      if (!seenOrigins.has(r.fromCity) && seenOrigins.size < 6 && !dimmed) {
        seenOrigins.add(r.fromCity);
        const origLbl = this.createCityLabel(r.fromCity, false);
        origLbl.position.set(p1[0], -p1[1], 1.55);
        this.plantGroup.add(origLbl);
      }

      // Parcel cube positioned at date-estimated progress (not GPS)
      const parcelPos = curve.getPoint(Math.max(0.05, Math.min(0.95, r.estimatedProgress)));
      const parcel = new THREE.Mesh(
        new THREE.BoxGeometry(isSelected ? 0.38 : 0.26, isSelected ? 0.38 : 0.26, isSelected ? 0.34 : 0.22),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: isSelected ? 0.8 : 0.4,
          transparent: true,
          opacity: dimmed ? 0.22 : 1
        })
      );
      parcel.position.copy(parcelPos);
      parcel.userData = { route: r };
      this.routeGroup.add(parcel);
      this.routeHitObjects.push(parcel);
      this.parcelAnimations.push({ curve, mesh: parcel, baseT: r.estimatedProgress, poId: r.purchaseOrderId });

      // Unique receiving plant pulsing beacon ring + floating 3D city label
      const plantKey = `${r.toCity}-${r.toState}`;
      if (!seenPlants.has(plantKey)) {
        seenPlants.add(plantKey);
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.22, 0.24, 16),
          new THREE.MeshStandardMaterial({ color: 0x7fe0b8, emissive: 0x7fe0b8, emissiveIntensity: 0.55 })
        );
        core.rotation.x = Math.PI / 2;
        core.position.set(p2[0], -p2[1], 0.92);
        this.plantGroup.add(core);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.22, 0.32, 24),
          new THREE.MeshBasicMaterial({ color: 0x7fe0b8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
        );
        ring.position.set(p2[0], -p2[1], 0.95);
        this.plantGroup.add(ring);
        this.plantRings.push(ring);

        const plantLbl = this.createCityLabel(r.toCity + ' Plant', true);
        plantLbl.position.set(p2[0], -p2[1], 2.05);
        this.plantGroup.add(plantLbl);
      }
    }
  }

  private onPointerMove(e: PointerEvent, canvas: HTMLCanvasElement): void {
    if (this.dragging) {
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.targetRotZ += dx * 0.008;
      this.targetTiltX = Math.max(0.18, Math.min(1.25, this.targetTiltX + dy * 0.006));
      return;
    }
    if (!this.camera) return;
    const rect = canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const allStateMeshes = [...this.stateMeshes.values()].flat();
    const hits = this.raycaster.intersectObjects(allStateMeshes, false);
    if (hits.length > 0) {
      const name: string = hits[0].object.userData['stateName'];
      if (this.hoveredName !== name) {
        this.hoveredName = name;
        this.rebuildStateHeights();
      }
      const d = this.data();
      const list = this.mode() === 'sending' ? (d?.sendingTotals || []) : (d?.receivingTotals || []);
      const found = list.find((s) => s.state.toLowerCase() === name.toLowerCase())
        || { state: name, ordersSent: 0, ordersReceived: 0, pendingOrders: 0, overdueOrders: 0, totalValue: 0 };
      this.hoveredState.set(found);
    } else if (this.hoveredName !== null) {
      this.hoveredName = null;
      this.hoveredState.set(null);
      this.rebuildStateHeights();
    }
  }

  private onClick(e: MouseEvent, canvas: HTMLCanvasElement): void {
    if (!this.camera) return;
    const rect = canvas.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const routeHits = this.raycaster.intersectObjects(this.routeHitObjects, false);
    if (routeHits.length > 0) {
      const route = routeHits[0].object.userData['route'] as DeliveryRouteItem;
      if (route) {
        this.focusRoute(route);
        return;
      }
    }

    const allStateMeshes = [...this.stateMeshes.values()].flat();
    const stateHits = this.raycaster.intersectObjects(allStateMeshes, false);
    if (stateHits.length > 0) {
      const name: string = stateHits[0].object.userData['stateName'];
      const d = this.data();
      const list = this.mode() === 'sending' ? (d?.sendingTotals || []) : (d?.receivingTotals || []);
      const found = list.find((s) => s.state.toLowerCase() === name.toLowerCase())
        || { state: name, ordersSent: 0, ordersReceived: 0, pendingOrders: 0, overdueOrders: 0, totalValue: 0 };
      this.selectedRoute.set(null);
      this.selectedState.set(found);
      this.rebuildRoutes();
      this.zoomBy(-2.5);
    }
  }

  private disposeThree(): void {
    if (this.rafId !== null) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    this.resizeObs?.disconnect();
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
    }
    this.renderer?.dispose();
    this.renderer?.domElement?.remove();
    this.renderer = undefined;
    this.scene = undefined;
    this.camera = undefined;
    this.mapGroup = undefined;
    this.routeGroup = undefined;
    this.stateMeshes.clear();
  }

  ngOnDestroy(): void {
    this.disposed = true;
    this.disposeThree();
  }
}
