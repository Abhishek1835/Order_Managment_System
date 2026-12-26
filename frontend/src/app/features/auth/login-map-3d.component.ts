import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { geoMercator, geoPath } from 'd3-geo';

interface MapStatePath {
  name: string;
  d: string;
  fill: string;
}

interface CityCoord {
  name: string;
  lng: number;
  lat: number;
  dx: number;
  dy: number;
  anchor: 'start' | 'middle' | 'end';
}

interface RenderedRoute {
  id: string;
  d: string;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  color: string;
  delaySec: number;
  active: boolean;
  arrived: boolean;
  px: number;
  py: number;
}

@Component({
  selector: 'app-login-map-3d',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ctrl-map-wrap">
      <svg class="india-svg"
           viewBox="0 0 620 680"
           preserveAspectRatio="xMidYMid meet"
           role="img"
           aria-label="Dark logistics map of India showing 6 sample procurement routes">
        <defs>
          <filter id="routeGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="borderGlow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" flood-color="#F5A55C" flood-opacity="0.18" />
          </filter>
        </defs>

        <!-- States, UTs & Islands -->
        <g filter="url(#borderGlow)" class="states-layer">
          <path *ngFor="let st of states()"
                [attr.d]="st.d"
                [attr.fill]="st.fill"
                stroke="rgba(245, 165, 92, 0.34)"
                stroke-width="0.95"
                stroke-linejoin="round">
            <title>{{ st.name }}</title>
          </path>
        </g>

        <!-- Animated sample route arcs -->
        <g class="routes-layer">
          <path *ngFor="let r of routes()"
                [attr.d]="r.d"
                fill="none"
                [attr.stroke]="r.color"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-dasharray="5 6"
                opacity="0.72"
                filter="url(#routeGlow)" />
        </g>

        <!-- Start dots & Destination pins with mint arrival ripple -->
        <g>
          <ng-container *ngFor="let r of routes()">
            <circle [attr.cx]="r.sx" [attr.cy]="r.sy" r="4.5" [attr.fill]="r.color" opacity="0.95" />
            <circle *ngIf="r.arrived"
                    class="arrival-ripple"
                    [attr.cx]="r.ex"
                    [attr.cy]="r.ey"
                    r="11"
                    fill="none"
                    stroke="#7FE0B8"
                    stroke-width="2.4" />
            <circle [attr.cx]="r.ex" [attr.cy]="r.ey" r="6" fill="#7FE0B8" stroke="#0E1613" stroke-width="2" />
          </ng-container>
        </g>

        <!-- Glowing travelling parcels -->
        <g *ngIf="!reducedMotion()">
          <ng-container *ngFor="let r of routes()">
            <g *ngIf="r.active" filter="url(#routeGlow)">
              <circle [attr.cx]="r.px" [attr.cy]="r.py" r="5" fill="#F5A55C" stroke="#FFF4E5" stroke-width="1.5" />
            </g>
          </ng-container>
        </g>

        <!-- Crisp city labels (>= 13px) -->
        <g class="city-labels">
          <text *ngFor="let c of labelCoords()"
                [attr.x]="c.x"
                [attr.y]="c.y"
                [attr.text-anchor]="c.anchor"
                class="city-label">
            {{ c.name }}
          </text>
        </g>
      </svg>

      <div class="sample-caption">
        <span class="cap-dot"></span>
        <span>Sample routes</span>
      </div>
    </div>
  `,
  styles: [`
    .ctrl-map-wrap {
      width: 100%;
      height: 100%;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .india-svg {
      width: 100%;
      height: 100%;
      max-height: 78vh;
      display: block;
    }
    .states-layer {
      animation: fadeUp 700ms ease both 180ms;
    }
    .routes-layer {
      animation: fadeUp 750ms ease both 420ms;
    }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .city-label {
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 13.5px;
      font-weight: 600;
      fill: #F4F1EA;
      paint-order: stroke;
      stroke: #0E1613;
      stroke-width: 4px;
      stroke-linejoin: round;
      pointer-events: none;
    }
    .arrival-ripple {
      animation: rippleOut 1.15s ease-out forwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    @keyframes rippleOut {
      0% { opacity: 0.95; transform: scale(0.75); }
      100% { opacity: 0; transform: scale(2.4); }
    }
    .sample-caption {
      position: absolute;
      bottom: 8px;
      left: 50%;
      transform: translateX(-50%);
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(14, 22, 19, 0.72);
      border: 1px solid rgba(244, 241, 234, 0.14);
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 13px;
      font-weight: 500;
      color: #D7D2C8;
      letter-spacing: 0.03em;
    }
    .cap-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #F5A55C;
      box-shadow: 0 0 8px #F5A55C;
    }
    @media (prefers-reduced-motion: reduce) {
      .states-layer, .routes-layer, .arrival-ripple { animation: none; }
    }
    @media (max-width: 960px) {
      .city-labels, .sample-caption { display: none; }
    }
  `]
})
export class LoginMap3dComponent implements AfterViewInit, OnDestroy {
  readonly states = signal<MapStatePath[]>([]);
  readonly routes = signal<RenderedRoute[]>([]);
  readonly labelCoords = signal<Array<{ name: string; x: number; y: number; anchor: string }>>([]);
  readonly reducedMotion = signal(false);

  private rafId: number | null = null;
  private startTs = 0;
  private routeCurves: Array<{ sx: number; sy: number; cx: number; cy: number; ex: number; ey: number }> = [];

  private readonly cities: Record<string, CityCoord> = {
    Ludhiana:   { name: 'Ludhiana',   lng: 75.8573, lat: 30.9010, dx: -10, dy: -8, anchor: 'end' },
    Delhi:      { name: 'Delhi',      lng: 77.2090, lat: 28.6139, dx: 12,  dy: -4, anchor: 'start' },
    Ahmedabad:  { name: 'Ahmedabad',  lng: 72.5714, lat: 23.0225, dx: -12, dy: 4,  anchor: 'end' },
    Jamshedpur: { name: 'Jamshedpur', lng: 86.2029, lat: 22.8046, dx: 10,  dy: -8, anchor: 'start' },
    Kolkata:    { name: 'Kolkata',    lng: 88.3639, lat: 22.5726, dx: 10,  dy: 14, anchor: 'start' },
    Pune:       { name: 'Pune',       lng: 73.8567, lat: 18.5204, dx: -12, dy: 6,  anchor: 'end' },
    Hyderabad:  { name: 'Hyderabad',  lng: 78.4867, lat: 17.3850, dx: 12,  dy: 4,  anchor: 'start' },
    Chennai:    { name: 'Chennai',    lng: 80.2707, lat: 13.0827, dx: 12,  dy: 6,  anchor: 'start' },
    Bengaluru:  { name: 'Bengaluru',  lng: 77.5946, lat: 12.9716, dx: -12, dy: 14, anchor: 'end' },
    Coimbatore: { name: 'Coimbatore', lng: 76.9558, lat: 11.0168, dx: -12, dy: 20, anchor: 'end' }
  };

  private readonly routeDefs: Array<[string, string, string, number]> = [
    ['Pune',       'Chennai',    '#F5A55C', 0],
    ['Ahmedabad',  'Bengaluru',  '#F5A55C', 0.5],
    ['Delhi',      'Kolkata',    '#F5A55C', 1.0],
    ['Jamshedpur', 'Pune',       '#7FE0B8', 3.4],
    ['Ludhiana',   'Hyderabad',  '#F5A55C', 3.9],
    ['Coimbatore', 'Delhi',      '#7FE0B8', 4.4]
  ];

  async ngAfterViewInit(): Promise<void> {
    this.reducedMotion.set(window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const res = await fetch('/geo/india-states.geojson');
    const geo = await res.json();

    const projection = geoMercator().fitExtent([[26, 20], [594, 650]], geo);
    const pathGen = geoPath(projection);

    const darkFills = ['#16241F', '#192923', '#15221D', '#1C2D27', '#172520', '#1A2B24'];
    const builtStates: MapStatePath[] = (geo.features || []).map((f: any, idx: number) => ({
      name: f.properties?.st_nm || f.properties?.name || '',
      d: pathGen(f) || '',
      fill: darkFills[idx % darkFills.length]
    })).filter((s: MapStatePath) => !!s.d);
    this.states.set(builtStates);

    this.labelCoords.set(
      Object.values(this.cities).map((c) => {
        const p = projection([c.lng, c.lat]) || [0, 0];
        return { name: c.name, x: p[0] + c.dx, y: p[1] + c.dy, anchor: c.anchor };
      })
    );

    const builtRoutes: RenderedRoute[] = [];
    this.routeCurves = [];

    this.routeDefs.forEach(([fromKey, toKey, color, delaySec]) => {
      const a = projection([this.cities[fromKey].lng, this.cities[fromKey].lat]);
      const b = projection([this.cities[toKey].lng, this.cities[toKey].lat]);
      if (!a || !b) return;
      const sx = a[0], sy = a[1];
      const ex = b[0], ey = b[1];
      const mx = (sx + ex) / 2;
      const my = (sy + ey) / 2;
      const dx = ex - sx;
      const dy = ey - sy;
      const dist = Math.hypot(dx, dy) || 1;
      const bend = Math.min(52, dist * 0.19);
      const cx = mx - (dy / dist) * bend;
      const cy = my + (dx / dist) * bend;

      this.routeCurves.push({ sx, sy, cx, cy, ex, ey });
      builtRoutes.push({
        id: `${fromKey}-${toKey}`,
        d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
        sx, sy, ex, ey,
        color,
        delaySec,
        active: false,
        arrived: false,
        px: sx,
        py: sy
      });
    });

    this.routes.set(builtRoutes);

    if (!this.reducedMotion()) {
      this.startTs = performance.now();
      const travelSec = 3.2;
      const cycleSec = 6.8;

      const tick = (now: number) => {
        if (!document.hidden) {
          const elapsed = (now - this.startTs) / 1000;
          this.routes.set(
            this.routes().map((r, i) => {
              const c = this.routeCurves[i];
              const local = ((elapsed - r.delaySec) % cycleSec + cycleSec) % cycleSec;
              const active = local < travelSec;
              const t = active ? local / travelSec : 1;
              const arrived = local >= travelSec && local < travelSec + 1.1;
              const inv = 1 - t;
              return {
                ...r,
                active,
                arrived,
                px: inv * inv * c.sx + 2 * inv * t * c.cx + t * t * c.ex,
                py: inv * inv * c.sy + 2 * inv * t * c.cy + t * t * c.ey
              };
            })
          );
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  }

  ngOnDestroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
