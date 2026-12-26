import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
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
    </section>

    <!-- 3D Map Workspace -->
    <div class="map-layout" *ngIf="viewMode() === '3d'">
      <div class="canvas-card cream-card">
        <div class="map-controls">
          <button type="button" class="ctrl-btn" (click)="rotateBy(-0.22)" title="Rotate left"><span class="material-icons-round">rotate_left</span></button>
          <button type="button" class="ctrl-btn" (click)="rotateBy(0.22)" title="Rotate right"><span class="material-icons-round">rotate_right</span></button>
          <button type="button" class="ctrl-btn" (click)="zoomBy(-2.2)" title="Zoom in"><span class="material-icons-round">zoom_in</span></button>
          <button type="button" class="ctrl-btn" (click)="zoomBy(2.2)" title="Zoom out"><span class="material-icons-round">zoom_out</span></button>
          <button type="button" class="ctrl-btn" (click)="tiltBy(0.14)" title="Tilt up"><span class="material-icons-round">expand_less</span></button>
          <button type="button" class="ctrl-btn" (click)="tiltBy(-0.14)" title="Tilt down"><span class="material-icons-round">expand_more</span></button>
          <button type="button" class="btn-secondary-soft reset-btn" (click)="resetView()">Reset View</button>
        </div>

        <div class="hover-tip" *ngIf="hoveredState() as hs">
          <strong>{{ hs.state }}</strong>
          <div>Sent: {{ hs.ordersSent }} &bull; Received: {{ hs.ordersReceived }}</div>
          <div>Pending: {{ hs.pendingOrders }} &bull; Overdue: {{ hs.overdueOrders }}</div>
          <div>Value: ₹{{ hs.totalValue | number:'1.0-0' }}</div>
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
        </div>
      </div>

      <!-- Right Detail Panel -->
      <aside class="side-panel cream-card">
        <ng-container *ngIf="selectedRoute() as r; else stateOrDefault">
          <div class="panel-head">
            <h3>{{ r.poNumber }}</h3>
            <button type="button" class="icon-close" (click)="selectedRoute.set(null)">&times;</button>
          </div>
          <app-status-badge [status]="r.overdue ? 'OVERDUE' : r.status"></app-status-badge>
          <dl class="detail-dl">
            <div><dt>Supplier</dt><dd>{{ r.supplierName }}</dd></div>
            <div><dt>Item &amp; Qty</dt><dd>{{ r.itemDescription }} (Qty {{ r.quantity }})</dd></div>
            <div><dt>Amount</dt><dd class="number-font"><strong>₹{{ r.totalAmount | number:'1.2-2' }}</strong></dd></div>
            <div><dt>From &rarr; To</dt><dd>{{ r.fromCity }}, {{ r.fromState }} &rarr; {{ r.toSiteName }} ({{ r.toCity }}, {{ r.toState }})</dd></div>
            <div><dt>Order / Expected Date</dt><dd>{{ r.orderDate }} &rarr; {{ r.expectedDeliveryDate }}</dd></div>
            <div><dt>Est. Progress</dt><dd>{{ (r.estimatedProgress * 100) | number:'1.0-0' }}% (date-based estimate)</dd></div>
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
              <button type="button" class="route-item" *ngFor="let r of stateRoutes()" (click)="selectedRoute.set(r)">
                <strong>{{ r.poNumber }}</strong>
                <span>{{ r.fromCity }} &rarr; {{ r.toCity }}</span>
                <small>₹{{ r.totalAmount | number:'1.0-0' }}</small>
              </button>
            </div>
          </ng-container>
        </ng-template>

        <ng-template #routeListTpl>
          <h3>Routes ({{ data()?.routes?.length || 0 }})</h3>
          <p class="muted-text helper">Click a state on the 3D map to inspect its totals, or select a route below.</p>
          <div class="route-list">
            <button type="button" class="route-item" *ngFor="let r of data()?.routes || []" (click)="selectedRoute.set(r)">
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

    .canvas-card { position: relative; padding: 0; overflow: hidden; min-height: 540px; display: flex; flex-direction: column; background: #F5EFE4; }
    .three-host { flex: 1; width: 100%; min-height: 500px; cursor: grab; }
    .three-host:active { cursor: grabbing; }

    .map-controls { position: absolute; top: 12px; left: 12px; display: flex; gap: 6px; flex-wrap: wrap; z-index: 4; }
    .ctrl-btn { width: 38px; height: 38px; border-radius: 10px; border: 1px solid var(--border-strong); background: rgba(255, 253, 249, 0.92); color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .ctrl-btn:hover { background: var(--surface-alt); }
    .reset-btn { padding: 6px 12px; font-size: 14px; }

    .hover-tip {
      position: absolute; top: 12px; right: 12px; z-index: 4;
      background: rgba(255, 253, 249, 0.95); border: 1px solid var(--border-strong);
      border-radius: 12px; padding: 10px 14px; font-size: 14px; box-shadow: var(--shadow-card);
      pointer-events: none;
    }
    .hover-tip strong { display: block; color: var(--primary-hover); margin-bottom: 2px; }

    .legend {
      display: flex; gap: 16px; flex-wrap: wrap; padding: 10px 16px;
      background: var(--surface); border-top: 1px solid var(--border); font-size: 14px; color: var(--text);
    }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .dot.issued, .ri-dot.issued { background: #A66E3E; }
    .dot.partial, .ri-dot.partial { background: #D9A27E; }
    .dot.received, .ri-dot.received { background: #5B8A58; }
    .dot.overdue, .ri-dot.overdue { background: #B85240; }
    .dot.draft, .ri-dot.draft { background: #9C948A; }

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
    .state-stats div { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 10px; }
    .state-stats span { display: block; font-size: 12px; color: var(--text-muted); }
    .state-stats strong { font-size: 20px; font-family: var(--font-display); }

    .route-list { display: flex; flex-direction: column; gap: 8px; }
    .route-item {
      text-align: left; padding: 10px 12px; border-radius: 10px;
      border: 1px solid var(--border); background: var(--bg); color: var(--text);
      cursor: pointer; display: flex; flex-direction: column; gap: 2px; font-size: 14px;
    }
    .route-item:hover { border-color: var(--primary); background: var(--surface-alt); }
    .ri-top { display: flex; justify-content: space-between; align-items: center; }
    .ri-dot { width: 9px; height: 9px; border-radius: 50%; }
    .route-item small { color: var(--text-muted); font-size: 13px; }
    .helper { font-size: 14px; margin: 0; }

    .table-scroll { overflow-x: auto; }
    .flat-table { width: 100%; border-collapse: collapse; font-size: 14px; }
    .flat-table th { text-align: left; padding: 12px; background: var(--surface-alt); border-bottom: 1px solid var(--border); }
    .flat-table td { padding: 12px; border-bottom: 1px solid var(--border); }
    .po-link { font-weight: 600; color: var(--primary-hover); }
    .geo-attribution { margin-top: 14px; font-size: 14px; color: var(--text-muted); }
  `]
})
export class DeliveryMapComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('threeHost') threeHost?: ElementRef<HTMLDivElement>;

  private readonly mapService = inject(DeliveryMapService);
  private readonly supplierService = inject(SupplierService);

  readonly mode = signal<'sending' | 'receiving'>('sending');
  readonly viewMode = signal<'3d' | 'table'>('3d');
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

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private mapGroup?: THREE.Group;
  private routeGroup?: THREE.Group;
  private stateMeshes: Map<string, THREE.Mesh[]> = new Map();
  private routeHitObjects: THREE.Object3D[] = [];
  private parcelAnimations: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; baseT: number }> = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private rafId: number | null = null;
  private resizeObs?: ResizeObserver;
  private geoFeatures: any[] = [];
  private projection = geoMercator().center([82.8, 22.4]).scale(22).translate([0, 0]);
  private rotZ = 0;
  private tiltX = 0.52;
  private camDist = 23;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private disposed = false;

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

  rotateBy(delta: number): void { this.rotZ += delta; this.applyCamera(); }
  zoomBy(delta: number): void { this.camDist = Math.max(10, Math.min(38, this.camDist + delta)); this.applyCamera(); }
  tiltBy(delta: number): void { this.tiltX = Math.max(0.15, Math.min(1.25, this.tiltX + delta)); this.applyCamera(); }
  resetView(): void { this.rotZ = 0; this.tiltX = 0.52; this.camDist = 23; this.selectedState.set(null); this.applyCamera(); }

  private applyCamera(): void {
    if (!this.mapGroup || !this.camera) return;
    this.mapGroup.rotation.z = this.rotZ;
    this.camera.position.set(0, -Math.sin(this.tiltX) * this.camDist, Math.cos(this.tiltX) * this.camDist);
    this.camera.lookAt(0, 0, 0.4);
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
    const height = Math.max(el.clientHeight, 500);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xfff5e6, 0.92));
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(12, -10, 22);
    scene.add(key);

    const mapGroup = new THREE.Group();
    const routeGroup = new THREE.Group();
    mapGroup.add(routeGroup);
    scene.add(mapGroup);

    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.mapGroup = mapGroup;
    this.routeGroup = routeGroup;
    this.applyCamera();

    const res = await fetch('/geo/india-states.geojson');
    if (this.disposed) return;
    const geo = await res.json();
    this.geoFeatures = geo.features || [];

    this.stateMeshes.clear();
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
        const g = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false });
        const mat = new THREE.MeshStandardMaterial({ color: 0xe8dfd0, roughness: 0.72, metalness: 0.04 });
        const m = new THREE.Mesh(g, mat);
        m.userData = { stateName: name };
        mapGroup.add(m);
        meshes.push(m);
      }
      this.stateMeshes.set(name, meshes);
    }

    this.rebuildStateHeights();
    this.rebuildRoutes();

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', (e) => { this.dragging = true; this.lastX = e.clientX; this.lastY = e.clientY; });
    canvas.addEventListener('pointerup', () => { this.dragging = false; });
    canvas.addEventListener('pointerleave', () => { this.dragging = false; this.hoveredState.set(null); });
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
      if (!reduced) {
        tick += 0.004;
        for (const p of this.parcelAnimations) {
          const offset = (p.baseT + (Math.sin(tick * 2) * 0.02)) % 1;
          const pos = p.curve.getPoint(Math.max(0.05, Math.min(0.95, offset)));
          p.mesh.position.copy(pos);
        }
      }
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  private rebuildStateHeights(): void {
    const d = this.data();
    const list = this.mode() === 'sending' ? (d?.sendingTotals || []) : (d?.receivingTotals || []);
    const byName = new Map(list.map((s) => [s.state.toLowerCase(), s]));
    const maxVal = Math.max(1, ...list.map((s) => Number(s.totalValue)));

    for (const [name, meshes] of this.stateMeshes.entries()) {
      const st = byName.get(name.toLowerCase());
      const ratio = st ? Math.min(1, Number(st.totalValue) / maxVal) : 0;
      const scaleZ = st ? 1 + ratio * 3.8 : 0.7;
      const color = st
        ? (st.overdueOrders > 0 ? 0xe6b7a9 : this.mode() === 'sending' ? 0xd9a27e : 0x9db59b)
        : 0xeae1d2;
      for (const m of meshes) {
        m.scale.z = scaleZ;
        (m.material as THREE.MeshStandardMaterial).color.setHex(color);
      }
    }
  }

  private rebuildRoutes(): void {
    if (!this.routeGroup) return;
    while (this.routeGroup.children.length > 0) {
      const child = this.routeGroup.children.pop()!;
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material?.dispose();
      }
    }
    this.routeHitObjects = [];
    this.parcelAnimations = [];

    const routes = this.data()?.routes || [];
    for (const r of routes) {
      const p1 = this.projection([r.fromLng, r.fromLat]);
      const p2 = this.projection([r.toLng, r.toLat]);
      if (!p1 || !p2) continue;

      const color = r.overdue
        ? 0xb85240
        : r.status === 'RECEIVED'
          ? 0x5b8a58
          : r.status === 'PARTIALLY_RECEIVED'
            ? 0xd9a27e
            : r.status === 'ISSUED'
              ? 0xa66e3e
              : 0x9c948a;

      const start = new THREE.Vector3(p1[0], -p1[1], 0.55);
      const end = new THREE.Vector3(p2[0], -p2[1], 0.55);
      const mid = start.clone().lerp(end, 0.5);
      mid.z = 1.6 + start.distanceTo(end) * 0.34;

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
      const lineMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
      const line = new THREE.Line(lineGeo, lineMat);
      line.userData = { route: r };
      this.routeGroup.add(line);
      this.routeHitObjects.push(line);

      // Parcel cube positioned at date-estimated progress (not GPS)
      const parcelPos = curve.getPoint(Math.max(0.05, Math.min(0.95, r.estimatedProgress)));
      const parcel = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.24),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25 })
      );
      parcel.position.copy(parcelPos);
      parcel.userData = { route: r };
      this.routeGroup.add(parcel);
      this.routeHitObjects.push(parcel);
      this.parcelAnimations.push({ curve, mesh: parcel, baseT: r.estimatedProgress });

      // Arrow cone at destination pointing direction
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.34, 6),
        new THREE.MeshStandardMaterial({ color })
      );
      cone.position.copy(end);
      cone.rotation.x = Math.PI / 2;
      this.routeGroup.add(cone);
    }
  }

  private onPointerMove(e: PointerEvent, canvas: HTMLCanvasElement): void {
    if (this.dragging) {
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.rotZ += dx * 0.008;
      this.tiltX = Math.max(0.15, Math.min(1.25, this.tiltX + dy * 0.006));
      this.applyCamera();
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
      const d = this.data();
      const list = this.mode() === 'sending' ? (d?.sendingTotals || []) : (d?.receivingTotals || []);
      const found = list.find((s) => s.state.toLowerCase() === name.toLowerCase())
        || { state: name, ordersSent: 0, ordersReceived: 0, pendingOrders: 0, overdueOrders: 0, totalValue: 0 };
      this.hoveredState.set(found);
    } else {
      this.hoveredState.set(null);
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
        this.selectedRoute.set(route);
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
