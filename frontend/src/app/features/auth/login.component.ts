import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ApiErrorResponse } from '../../core/models/procurement.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { LoginMap3dComponent } from './login-map-3d.component';

interface DemoAccount {
  label: string;
  role: string;
  email: string;
  password: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LoginMap3dComponent],
  template: `
    <div class="ctrl-canvas">
      <div class="dot-grid" aria-hidden="true"></div>
      <div class="horizon-grid" aria-hidden="true"></div>
      <div class="warm-glow" aria-hidden="true"></div>
      <div class="mint-glow" aria-hidden="true"></div>

      <!-- Rotating Seasonal Weather Overlay (agent keeps delivering underneath!) -->
      <div class="season-layer" [ngClass]="'season-' + currentSeason()" aria-hidden="true">
        <div class="season-tint"></div>

        <!-- Snowflakes (visible during 'snow') -->
        <div class="weather-group snow-group">
          <span class="snow-flake" *ngFor="let p of weatherParticles"
                [style.left.%]="p.left"
                [style.width.px]="p.size"
                [style.height.px]="p.size"
                [style.animationDuration.s]="p.snowDur"
                [style.animationDelay.s]="p.delay"></span>
        </div>

        <!-- Autumn drifting leaves (visible during 'autumn') -->
        <div class="weather-group leaf-group">
          <span class="autumn-leaf" *ngFor="let p of weatherParticles.slice(0, 18)"
                [style.left.%]="p.left"
                [style.width.px]="p.leafW"
                [style.height.px]="p.leafH"
                [style.animationDuration.s]="p.leafDur"
                [style.animationDelay.s]="p.delay"></span>
        </div>
      </div>

      <!-- Ambient Radar Sonar Rings behind the India Map -->
      <div class="radar-wrap" aria-hidden="true">
        <span class="radar-ring r1"></span>
        <span class="radar-ring r2"></span>
        <span class="radar-ring r3"></span>
        <span class="radar-static"></span>
        <span class="radar-cross-h"></span>
        <span class="radar-cross-v"></span>
      </div>

      <!-- Subtle Floating Ambient Logistics Nodes -->
      <div class="bg-particles" aria-hidden="true">
        <span class="p-dot pd1"></span>
        <span class="p-dot pd2"></span>
        <span class="p-dot pd3"></span>
        <span class="p-dot pd4"></span>
        <span class="p-dot pd5"></span>
        <span class="p-dot pd6"></span>
        <span class="p-dot pd7"></span>
        <span class="p-dot pd8"></span>
      </div>

      <!-- Faint Corner Telemetry Marks -->
      <div class="hud-mark hud-tl" aria-hidden="true">GRID 20.59°N &middot; 78.96°E</div>
      <div class="hud-mark hud-tr" aria-hidden="true">CORRIDORS &middot; 06 SAMPLE</div>
      <div class="hud-mark hud-bl" aria-hidden="true">ZONE &middot; IST UTC+05:30</div>

      <!-- Top Bar -->
      <header class="top-bar">
        <div class="brand-lockup">
          <div class="brand-mark">P</div>
          <span class="brand-name">ProcureFlow</span>
        </div>

        <div class="top-right">
          <button type="button" class="season-pill" (click)="nextSeason()" title="Click to preview next season">
            <span class="material-icons-round">{{ seasonIcon() }}</span>
            <span>{{ seasonLabel() }}</span>
          </button>
          <div class="sys-pill">
            <span class="live-dot"></span>
            <span>Control Room Ready</span>
          </div>
          <div class="help-wrap">
            <button type="button" class="help-link" (click)="helpOpen.set(!helpOpen())">
              Need help?
            </button>
            <div class="help-popover" *ngIf="helpOpen()">
              For password resets or account access, please contact your system administrator.
              <a routerLink="/contact" class="help-cta" (click)="helpOpen.set(false)">Contact Owners &amp; Admins &rarr;</a>
            </div>
          </div>
        </div>
      </header>

      <!-- Main Canvas Layout -->
      <main class="stage">
        <section class="map-zone">
          <div class="hero-left-col">
            <div class="headline-wrap">
              <div class="hero-kicker">
                <span class="material-icons-round">local_shipping</span>
                <span>PROCURE-TO-ORDER LOGISTICS</span>
              </div>
              <h1>Every order,<br><span>in motion.</span></h1>
              <p class="hero-sub">
                Unified requisitions, supplier bids, purchase orders &amp; inter-state freight tracking in one calm workspace.
              </p>
            </div>

            <!-- Compact Illustrative Stats -->
            <div class="stat-grid">
              <div class="mini-stat snow-host">
                <div class="snow-cap mini" [class.visible]="currentSeason() === 'snow'" aria-hidden="true">
                  <span class="snow-puff" *ngFor="let p of miniSnowPuffs; let i = index"
                        [class.cleared]="clearedMini().has('s1-' + i)"
                        (pointerenter)="brushSnow('mini', 's1-' + i)"
                        [style.left.%]="p.left"
                        [style.width.px]="p.w"
                        [style.height.px]="p.h"></span>
                </div>
                <strong>5</strong>
                <span>Receiving Plants</span>
              </div>
              <div class="mini-stat snow-host">
                <div class="snow-cap mini" [class.visible]="currentSeason() === 'snow'" aria-hidden="true">
                  <span class="snow-puff" *ngFor="let p of miniSnowPuffs; let i = index"
                        [class.cleared]="clearedMini().has('s2-' + i)"
                        (pointerenter)="brushSnow('mini', 's2-' + i)"
                        [style.left.%]="p.left"
                        [style.width.px]="p.w"
                        [style.height.px]="p.h"></span>
                </div>
                <strong>14+</strong>
                <span>Supplier States</span>
              </div>
              <div class="mini-stat snow-host">
                <div class="snow-cap mini" [class.visible]="currentSeason() === 'snow'" aria-hidden="true">
                  <span class="snow-puff" *ngFor="let p of miniSnowPuffs; let i = index"
                        [class.cleared]="clearedMini().has('s3-' + i)"
                        (pointerenter)="brushSnow('mini', 's3-' + i)"
                        [style.left.%]="p.left"
                        [style.width.px]="p.w"
                        [style.height.px]="p.h"></span>
                </div>
                <strong>36</strong>
                <span>States &amp; UTs Mapped</span>
              </div>
            </div>

            <!-- Rich Multi-Layer Animated Logistics Scene -->
            <div class="courier-scene snow-host" aria-hidden="true">
              <div class="snow-cap wide" [class.visible]="currentSeason() === 'snow'">
                <span class="snow-puff" *ngFor="let p of sceneSnowPuffs; let i = index"
                      [class.cleared]="clearedScene().has(i)"
                      (pointerenter)="brushSnow('scene', i)"
                      [style.left.%]="p.left"
                      [style.width.px]="p.w"
                      [style.height.px]="p.h"></span>
              </div>
              <div class="scene-tag"><span class="tiny-pulse"></span>DISPATCH ANIMATION</div>
              <svg viewBox="0 0 420 185" class="courier-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0B1310"/>
                    <stop offset="70%" stop-color="#13211C"/>
                    <stop offset="100%" stop-color="#192A23"/>
                  </linearGradient>
                  <linearGradient id="roadGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#F5A55C" stop-opacity="0.22"/>
                    <stop offset="50%" stop-color="#F5A55C" stop-opacity="0.72"/>
                    <stop offset="100%" stop-color="#7FE0B8" stop-opacity="0.9"/>
                  </linearGradient>
                  <linearGradient id="headBeam" x1="0" y1="0.5" x2="1" y2="0.5">
                    <stop offset="0%" stop-color="#F5A55C" stop-opacity="0.55"/>
                    <stop offset="100%" stop-color="#F5A55C" stop-opacity="0"/>
                  </linearGradient>
                  <linearGradient id="lampPool" x1="0.5" y1="0" x2="0.5" y2="1">
                    <stop offset="0%" stop-color="#F5A55C" stop-opacity="0.26"/>
                    <stop offset="100%" stop-color="#F5A55C" stop-opacity="0"/>
                  </linearGradient>
                  <linearGradient id="truckBeam" x1="1" y1="0.5" x2="0" y2="0.5">
                    <stop offset="0%" stop-color="#F5C77E" stop-opacity="0.32"/>
                    <stop offset="100%" stop-color="#F5C77E" stop-opacity="0"/>
                  </linearGradient>
                </defs>

                <!-- Sky backdrop -->
                <rect x="0" y="0" width="420" height="185" fill="url(#skyGrad)"/>

                <!-- Subtle ambient moon glow -->
                <circle cx="348" cy="30" r="24" fill="rgba(245,165,92,0.08)"/>
                <circle cx="348" cy="30" r="10" fill="rgba(244,241,234,0.82)"/>
                <circle cx="352" cy="27" r="9" fill="#0D1613"/>

                <!-- Twinkling stars -->
                <circle cx="52" cy="24" r="1.2" fill="#F4F1EA" class="star s1"/>
                <circle cx="118" cy="18" r="1" fill="#F4F1EA" class="star s2"/>
                <circle cx="176" cy="32" r="1.3" fill="#F5A55C" class="star s3"/>
                <circle cx="242" cy="20" r="1.1" fill="#F4F1EA" class="star s1"/>
                <circle cx="294" cy="36" r="1" fill="#7FE0B8" class="star s2"/>
                <circle cx="388" cy="52" r="1.2" fill="#F4F1EA" class="star s3"/>

                <!-- Drifting soft clouds -->
                <g class="cloud c1" opacity="0.22">
                  <ellipse cx="90" cy="40" rx="22" ry="6" fill="#A4B0A9"/>
                  <ellipse cx="104" cy="36" rx="14" ry="5" fill="#A4B0A9"/>
                </g>
                <g class="cloud c2" opacity="0.16">
                  <ellipse cx="260" cy="48" rx="26" ry="5.5" fill="#A4B0A9"/>
                  <ellipse cx="274" cy="44" rx="16" ry="4.5" fill="#A4B0A9"/>
                </g>

                <!-- Overhead Delivery Drone -->
                <g class="drone-flight">
                  <ellipse cx="18" cy="12" rx="12" ry="2.2" fill="#7FE0B8" opacity="0.35" class="rotor"/>
                  <line x1="6" y1="12" x2="30" y2="12" stroke="#F4F1EA" stroke-width="1.6" stroke-linecap="round"/>
                  <rect x="13" y="12" width="10" height="5" rx="2" fill="#1C3028" stroke="#7FE0B8" stroke-width="1"/>
                  <line x1="18" y1="17" x2="18" y2="21" stroke="rgba(244,241,234,0.6)" stroke-width="1"/>
                  <rect x="14" y="21" width="8" height="6" rx="1" fill="#F5A55C"/>
                  <circle cx="18" cy="14.5" r="1.1" fill="#7FE0B8"/>
                </g>

                <!-- Far City Skyline Silhouette -->
                <path d="M0 132 L0 100 L28 100 L28 132
                         L46 132 L46 84 L70 84 L70 132
                         L84 132 L84 94 L112 94 L112 132
                         L132 132 L132 76 L154 76 L154 132
                         L170 132 L170 98 L198 98 L198 132
                         L214 132 L214 82 L240 82 L240 132
                         L258 132 L258 92 L286 92 L286 132
                         L308 132 L308 86 L334 86 L334 132
                         L356 132 L356 96 L388 96 L388 132 L420 132 Z"
                      fill="#121F1A"/>

                <!-- Lit distant windows -->
                <g fill="#F5A55C" opacity="0.45">
                  <rect x="52" y="92" width="4" height="5" rx="0.5"/>
                  <rect x="60" y="92" width="4" height="5" rx="0.5"/>
                  <rect x="52" y="102" width="4" height="5" rx="0.5"/>
                  <rect x="138" y="84" width="4" height="5" rx="0.5"/>
                  <rect x="146" y="94" width="4" height="5" rx="0.5"/>
                  <rect x="220" y="90" width="4" height="5" rx="0.5"/>
                  <rect x="228" y="90" width="4" height="5" rx="0.5"/>
                  <rect x="228" y="102" width="4" height="5" rx="0.5"/>
                </g>
                <g fill="#7FE0B8" opacity="0.45">
                  <rect x="92" y="102" width="4" height="5" rx="0.5"/>
                  <rect x="178" y="106" width="4" height="5" rx="0.5"/>
                  <rect x="268" y="100" width="4" height="5" rx="0.5"/>
                  <rect x="316" y="96" width="4" height="5" rx="0.5"/>
                </g>

                <!-- Factory Smokestack Steam -->
                <circle cx="142" cy="70" r="4" fill="rgba(244,241,234,0.16)" class="steam st1"/>
                <circle cx="146" cy="64" r="5" fill="rgba(244,241,234,0.12)" class="steam st2"/>
                <circle cx="140" cy="58" r="6" fill="rgba(244,241,234,0.08)" class="steam st3"/>

                <!-- Street Lamps casting soft amber cones -->
                <g *ngFor="let lx of [108, 210, 304]">
                  <polygon [attr.points]="(lx-18)+',136 '+(lx+18)+',136 '+(lx+2)+',84 '+(lx-2)+',84'" fill="url(#lampPool)"/>
                  <line [attr.x1]="lx" y1="84" [attr.x2]="lx" y2="132" stroke="rgba(244,241,234,0.28)" stroke-width="1.6"/>
                  <circle [attr.cx]="lx" cy="84" r="2.8" fill="#F5A55C"/>
                </g>

                <!-- Background Cargo Truck (opposite staggered lane) -->
                <g class="bg-truck" opacity="0.85">
                  <polygon points="0,122 -36,114 -36,132 0,127" fill="url(#truckBeam)"/>
                  <!-- Cab -->
                  <path d="M2 126 L2 115 L14 115 L18 121 L18 126 Z" fill="#1E332B" stroke="#8CB3B0" stroke-width="1.1"/>
                  <rect x="4" y="117" width="8" height="4.5" rx="0.8" fill="rgba(245,165,92,0.5)"/>
                  <!-- Trailer -->
                  <rect x="20" y="109" width="38" height="17" rx="1.5" fill="#162721" stroke="rgba(244,241,234,0.3)" stroke-width="1"/>
                  <rect x="26" y="114" width="26" height="2" rx="1" fill="#F5A55C" opacity="0.6"/>
                  <circle cx="57" cy="123" r="1.4" fill="#F08A7E"/>
                  <!-- Wheels -->
                  <circle cx="10" cy="127" r="3.6" fill="#0E1613" stroke="#8CB3B0" stroke-width="1.2"/>
                  <circle cx="28" cy="127" r="3.6" fill="#0E1613" stroke="#8CB3B0" stroke-width="1.2"/>
                  <circle cx="49" cy="127" r="3.6" fill="#0E1613" stroke="#8CB3B0" stroke-width="1.2"/>
                </g>

                <!-- Asphalt Highway & Glowing Route Track -->
                <rect x="0" y="130" width="420" height="28" fill="#0C1310"/>
                <line x1="0" y1="130" x2="420" y2="130" stroke="rgba(244,241,234,0.16)" stroke-width="1.2"/>
                <line x1="0" y1="158" x2="420" y2="158" stroke="rgba(244,241,234,0.10)" stroke-width="1"/>
                <line x1="0" y1="144" x2="420" y2="144" stroke="url(#roadGrad)" stroke-width="2.2" stroke-dasharray="12 10" class="road-dash"/>

                <!-- Left Origin: Supplier Hub Warehouse -->
                <g transform="translate(14, 98)">
                  <rect x="2" y="12" width="40" height="30" rx="2" fill="#172721" stroke="#F5A55C" stroke-width="1.4"/>
                  <polygon points="0,14 22,2 44,14" fill="#1F322A" stroke="#F5A55C" stroke-width="1.2"/>
                  <rect x="13" y="24" width="18" height="18" rx="1" fill="rgba(245,165,92,0.2)"/>
                  <line x1="13" y1="30" x2="31" y2="30" stroke="#F5A55C" stroke-width="0.9" stroke-opacity="0.6"/>
                  <line x1="13" y1="36" x2="31" y2="36" stroke="#F5A55C" stroke-width="0.9" stroke-opacity="0.6"/>
                  <circle cx="22" cy="42" r="3.2" fill="#F5A55C"/>
                </g>

                <!-- Right Destination: Receiving Plant Pin -->
                <g transform="translate(362, 96)">
                  <circle cx="20" cy="46" r="7" stroke="#7FE0B8" stroke-width="2.2" class="arrival-ripple"/>
                  <circle cx="20" cy="46" r="7" stroke="#7FE0B8" stroke-width="1.5" class="arrival-ripple delay"/>
                  <g class="delivered-pop">
                    <circle cx="20" cy="-6" r="11" fill="#7FE0B8"/>
                    <path d="M15.5 -5.5 L18.8 -2.2 L25 -8.8" stroke="#0E1613" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                    <rect x="-12" y="-32" width="64" height="17" rx="8.5" fill="rgba(127,224,184,0.2)" stroke="#7FE0B8" stroke-width="1"/>
                    <text x="20" y="-20.5" text-anchor="middle" fill="#9DF0CE" font-size="9" font-family="Inter, sans-serif" font-weight="700">DELIVERED</text>
                  </g>
                  <path d="M20 6 C11 6 5 12.2 5 20.2 C5 30 20 46 20 46 C20 46 35 30 35 20.2 C35 12.2 29 6 20 6 Z"
                        fill="#172A23" stroke="#7FE0B8" stroke-width="1.7"/>
                  <circle cx="20" cy="20" r="5.5" fill="#7FE0B8"/>
                </g>

                <!-- PRIMARY HERO: Delivery Agent on Bike (rides left -> right, vanishes into ripple) -->
                <g class="bike-rider">
                  <g class="bike-bob">
                    <!-- Soft ground shadow -->
                    <ellipse cx="28" cy="147" rx="22" ry="3.2" fill="rgba(0,0,0,0.45)"/>

                    <!-- Headlight cone illuminating road -->
                    <polygon points="52,126 118,112 118,146 52,136" fill="url(#headBeam)"/>

                    <!-- Exhaust / speed dust puffs -->
                    <circle cx="-5" cy="140" r="3.4" fill="rgba(245,165,92,0.48)" class="puff p1"/>
                    <circle cx="-13" cy="136" r="2.6" fill="rgba(244,241,234,0.32)" class="puff p2"/>
                    <circle cx="-22" cy="140" r="1.9" fill="rgba(244,241,234,0.2)" class="puff p3"/>

                    <!-- Rear insulated amber delivery box -->
                    <rect x="-3" y="106" width="19" height="17" rx="3" fill="#F5A55C" stroke="#0E1613" stroke-width="1.1"/>
                    <line x1="6.5" y1="106" x2="6.5" y2="123" stroke="#0E1613" stroke-width="1" stroke-opacity="0.38"/>
                    <rect x="2" y="112" width="9" height="4" rx="1" fill="#0E1613" opacity="0.28"/>

                    <!-- Scooter frame & body -->
                    <path d="M12 138 L22 124 L42 124 L49 138 Z" fill="#1C3028" stroke="#F5A55C" stroke-width="1.8" stroke-linejoin="round"/>
                    <path d="M40 124 L46 109 L52 109" stroke="#F4F1EA" stroke-width="2.2" stroke-linecap="round"/>
                    <circle cx="51" cy="126" r="2.8" fill="#F5A55C"/>
                    <circle cx="11" cy="127" r="2" fill="#F08A7E"/>

                    <!-- Rider body & arms -->
                    <path d="M23 121 L28 107 L41 111" stroke="#F4F1EA" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M25 120 L33 129 L31 138" stroke="#7FE0B8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                    <!-- Visor helmet -->
                    <circle cx="30" cy="99" r="6.5" fill="#F4F1EA"/>
                    <path d="M31.5 97 H36.5" stroke="#0E1613" stroke-width="2.6" stroke-linecap="round"/>

                    <!-- Rear spoked spinning wheel -->
                    <g transform="translate(13, 139)">
                      <g class="wheel-spin">
                        <circle cx="0" cy="0" r="8.5" fill="#0E1613" stroke="#F5A55C" stroke-width="2.2"/>
                        <line x1="-6" y1="0" x2="6" y2="0" stroke="rgba(244,241,234,0.55)" stroke-width="1.1"/>
                        <line x1="0" y1="-6" x2="0" y2="6" stroke="rgba(244,241,234,0.55)" stroke-width="1.1"/>
                      </g>
                    </g>

                    <!-- Front spoked spinning wheel -->
                    <g transform="translate(47, 139)">
                      <g class="wheel-spin">
                        <circle cx="0" cy="0" r="8.5" fill="#0E1613" stroke="#F5A55C" stroke-width="2.2"/>
                        <line x1="-6" y1="0" x2="6" y2="0" stroke="rgba(244,241,234,0.55)" stroke-width="1.1"/>
                        <line x1="0" y1="-6" x2="0" y2="6" stroke="rgba(244,241,234,0.55)" stroke-width="1.1"/>
                      </g>
                    </g>
                  </g>
                </g>

                <!-- Bottom Hub Labels -->
                <text x="36" y="174" text-anchor="middle" fill="#B6C2BB" font-size="10.5" font-family="Inter, sans-serif" font-weight="600">Supplier Hub</text>
                <text x="210" y="174" text-anchor="middle" fill="#7D8C84" font-size="9.5" font-family="Inter, sans-serif">Active Dispatch Corridor</text>
                <text x="382" y="174" text-anchor="middle" fill="#9DF0CE" font-size="10.5" font-family="Inter, sans-serif" font-weight="600">Plant Delivery</text>
              </svg>
            </div>
          </div>

          <div class="map-box">
            <app-login-map-3d></app-login-map-3d>
          </div>
        </section>

        <!-- Floating Frosted-Glass Sign-In Card -->
        <section class="card-zone">
          <div class="glass-card snow-host" [class.shake]="shakeCard()">
            <div class="snow-cap card" [class.visible]="currentSeason() === 'snow'" aria-hidden="true">
              <span class="snow-puff" *ngFor="let p of cardSnowPuffs; let i = index"
                    [class.cleared]="clearedCard().has(i)"
                    (pointerenter)="brushSnow('card', i)"
                    [style.left.%]="p.left"
                    [style.width.px]="p.w"
                    [style.height.px]="p.h"></span>
            </div>
            <div class="card-head">
              <h2>Welcome back</h2>
              <p>Sign in to your procurement control room.</p>
            </div>

            <div class="banner warn" *ngIf="sessionExpired()">
              <span class="material-icons-round">schedule</span>
              <span>Your session expired. Please sign in again.</span>
            </div>

            <div class="banner" [ngClass]="isLocked() ? 'locked' : 'error'" *ngIf="errorMessage()">
              <span class="material-icons-round">{{ isLocked() ? 'lock_clock' : 'error_outline' }}</span>
              <span>{{ errorMessage() }}</span>
            </div>

            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <!-- Floating-label Email -->
              <div class="float-field" [class.has-val]="!!form.get('email')?.value" [class.invalid]="showError('email')">
                <span class="material-icons-round lead-ico">mail_outline</span>
                <input id="login-email"
                       type="email"
                       formControlName="email"
                       autocomplete="username"
                       placeholder=" " />
                <label for="login-email">Work email</label>
              </div>
              <span class="field-err" *ngIf="showError('email')">
                {{ form.get('email')?.hasError('required') ? 'Email is required' : 'Enter a valid email address' }}
              </span>

              <!-- Floating-label Password -->
              <div class="float-field" [class.has-val]="!!form.get('password')?.value" [class.invalid]="showError('password')">
                <span class="material-icons-round lead-ico">lock_outline</span>
                <input id="login-password"
                       [type]="showPassword() ? 'text' : 'password'"
                       class="pw-input"
                       formControlName="password"
                       autocomplete="current-password"
                       placeholder=" " />
                <label for="login-password">Password</label>
                <button type="button"
                        class="pw-toggle"
                        (click)="showPassword.set(!showPassword())"
                        [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'">
                  <span class="material-icons-round">{{ showPassword() ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
              <span class="field-err" *ngIf="showError('password')">Password is required</span>

              <div class="meta-row">
                <label class="remember">
                  <input type="checkbox" formControlName="rememberMe" />
                  <span>Remember me</span>
                </label>
                <button type="button" class="forgot-link" (click)="helpOpen.set(true)">Forgot password?</button>
              </div>

              <button type="submit" class="amber-btn" [disabled]="form.invalid || loading()">
                <span class="spinner" *ngIf="loading()"></span>
                <span>{{ loading() ? 'Signing in...' : 'Sign in' }}</span>
              </button>
            </form>

            <!-- Compact dev-only role chips -->
            <div class="demo-wrap" *ngIf="isDev">
              <div class="demo-label">Dev quick fill</div>
              <div class="chip-row">
                <button type="button"
                        class="role-chip"
                        *ngFor="let d of demoAccounts"
                        (click)="fillDemo(d)"
                        [title]="d.email">
                  {{ d.role }} &middot; {{ d.label.split(' ')[0] }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <!-- Bottom Control-Room Strip -->
      <footer class="bottom-strip">
        <div class="strip-item">
          <span class="material-icons-round">verified_user</span>
          <span>JWT &amp; 5-Role RBAC Protected</span>
        </div>
        <div class="strip-sep"></div>
        <div class="strip-item">
          <span class="material-icons-round">compare_arrows</span>
          <span>Side-by-Side Bid Comparison</span>
        </div>
        <div class="strip-sep"></div>
        <div class="strip-item">
          <span class="material-icons-round">public</span>
          <span>3D India Delivery Map</span>
        </div>
        <div class="strip-note">
          Illustrative sample agents &amp; routes shown &mdash; sign in for live orders
        </div>
      </footer>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      color: #F4F1EA;
    }

    .ctrl-canvas {
      position: relative;
      min-height: 100vh;
      width: 100%;
      background: #0E1613;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      animation: bgFade 500ms ease both;
    }
    @keyframes bgFade {
      from { opacity: 0.7; }
      to   { opacity: 1; }
    }

    .dot-grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(244, 241, 234, 0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(244, 241, 234, 0.025) 1px, transparent 1px),
        radial-gradient(rgba(244, 241, 234, 0.10) 1px, transparent 1px);
      background-size: 112px 112px, 112px 112px, 28px 28px;
      pointer-events: none;
    }
    .horizon-grid {
      position: absolute;
      left: -10%;
      right: -10%;
      bottom: 0;
      height: 44%;
      background-image:
        linear-gradient(rgba(245, 165, 92, 0.07) 1px, transparent 1px),
        linear-gradient(90deg, rgba(127, 224, 184, 0.05) 1px, transparent 1px);
      background-size: 64px 40px;
      transform: perspective(420px) rotateX(62deg);
      transform-origin: bottom center;
      mask-image: linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 88%);
      -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 88%);
      pointer-events: none;
      animation: gridDrift 12s linear infinite;
    }
    @keyframes gridDrift {
      from { background-position: 0 0; }
      to   { background-position: 0 40px; }
    }
    .warm-glow {
      position: absolute;
      left: 44%;
      top: 48%;
      width: 780px;
      height: 780px;
      transform: translate(-50%, -50%);
      background: radial-gradient(circle, rgba(245, 165, 92, 0.16) 0%, rgba(127, 224, 184, 0.06) 44%, transparent 72%);
      pointer-events: none;
    }
    .mint-glow {
      position: absolute;
      right: 6%;
      bottom: 8%;
      width: 520px;
      height: 520px;
      background: radial-gradient(circle, rgba(127, 224, 184, 0.11) 0%, transparent 68%);
      pointer-events: none;
    }

    /* Ambient Radar Sonar Rings */
    .radar-wrap {
      position: absolute;
      left: 46%;
      top: 50%;
      width: 680px;
      height: 680px;
      transform: translate(-50%, -50%);
      pointer-events: none;
      z-index: 1;
    }
    .radar-static {
      position: absolute;
      inset: 14%;
      border-radius: 50%;
      border: 1px dashed rgba(244, 241, 234, 0.09);
    }
    .radar-cross-h {
      position: absolute; left: 0; right: 0; top: 50%; height: 1px;
      background: linear-gradient(90deg, transparent, rgba(245, 165, 92, 0.12), transparent);
    }
    .radar-cross-v {
      position: absolute; top: 0; bottom: 0; left: 50%; width: 1px;
      background: linear-gradient(180deg, transparent, rgba(127, 224, 184, 0.10), transparent);
    }
    .radar-ring {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 1px solid rgba(245, 165, 92, 0.22);
      opacity: 0;
      animation: radarExpand 6.5s ease-out infinite;
    }
    .radar-ring.r2 { animation-delay: 2.1s; border-color: rgba(127, 224, 184, 0.20); }
    .radar-ring.r3 { animation-delay: 4.2s; }
    @keyframes radarExpand {
      0%   { transform: scale(0.18); opacity: 0; }
      15%  { opacity: 0.45; }
      100% { transform: scale(1.06); opacity: 0; }
    }

    /* Floating Ambient Nodes */
    .bg-particles {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 1;
    }
    .p-dot {
      position: absolute;
      border-radius: 50%;
      animation: floatUp 14s ease-in-out infinite;
      opacity: 0.35;
    }
    .pd1 { left: 8%;  top: 78%; width: 5px; height: 5px; background: #F5A55C; box-shadow: 0 0 12px #F5A55C; animation-duration: 13s; }
    .pd2 { left: 22%; top: 30%; width: 4px; height: 4px; background: #7FE0B8; box-shadow: 0 0 10px #7FE0B8; animation-duration: 16s; animation-delay: 1s; }
    .pd3 { left: 37%; top: 82%; width: 6px; height: 6px; background: #F5A55C; box-shadow: 0 0 14px #F5A55C; animation-duration: 15s; animation-delay: 2.4s; }
    .pd4 { left: 54%; top: 22%; width: 4px; height: 4px; background: #F4F1EA; box-shadow: 0 0 8px #F4F1EA;  animation-duration: 18s; animation-delay: 0.6s; }
    .pd5 { left: 66%; top: 72%; width: 5px; height: 5px; background: #7FE0B8; box-shadow: 0 0 12px #7FE0B8; animation-duration: 14s; animation-delay: 3.1s; }
    .pd6 { left: 78%; top: 26%; width: 4px; height: 4px; background: #F5A55C; box-shadow: 0 0 10px #F5A55C; animation-duration: 17s; animation-delay: 1.5s; }
    .pd7 { left: 91%; top: 64%; width: 5px; height: 5px; background: #7FE0B8; box-shadow: 0 0 12px #7FE0B8; animation-duration: 15s; animation-delay: 4s; }
    .pd8 { left: 14%; top: 18%; width: 3px; height: 3px; background: #F5A55C; box-shadow: 0 0 8px #F5A55C;  animation-duration: 19s; animation-delay: 2s; }
    @keyframes floatUp {
      0%, 100% { transform: translate(0, 0) scale(1);      opacity: 0.22; }
      50%      { transform: translate(18px, -46px) scale(1.25); opacity: 0.68; }
    }

    /* Faint Corner Telemetry Marks */
    .hud-mark {
      position: absolute;
      z-index: 3;
      font-family: 'Inter', monospace;
      font-size: 10px;
      letter-spacing: 0.14em;
      color: rgba(244, 241, 234, 0.26);
      pointer-events: none;
    }
    .hud-tl { left: 40px; top: 70px; }
    .hud-tr { right: 40px; top: 70px; }
    .hud-bl { left: 40px; bottom: 52px; }

    /* Brushable Accumulated Snow Caps on Boxes */
    .snow-host {
      position: relative;
    }
    .snow-cap {
      position: absolute;
      left: 6px;
      right: 6px;
      top: -10px;
      height: 22px;
      pointer-events: none;
      opacity: 0;
      transition: opacity 900ms ease;
      z-index: 12;
    }
    .snow-cap.mini {
      left: 4px;
      right: 4px;
      top: -7px;
      height: 15px;
    }
    .snow-cap.wide {
      top: -9px;
      height: 18px;
    }
    .snow-cap.visible {
      opacity: 1;
    }
    .snow-puff {
      position: absolute;
      bottom: 0;
      border-radius: 999px 999px 45% 45%;
      background: radial-gradient(circle at 38% 30%, #FFFFFF 0%, #EAF3F6 62%, #C9DCE3 100%);
      box-shadow: 0 3px 10px rgba(215, 236, 245, 0.38), inset 0 -2px 3px rgba(145, 178, 192, 0.42);
      transform: translateX(-50%) scale(1);
      pointer-events: auto;
      cursor: crosshair;
      transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease;
    }
    .snow-cap:not(.visible) .snow-puff {
      pointer-events: none;
    }
    .snow-puff:hover,
    .snow-puff.cleared {
      opacity: 0;
      transform: translateX(-50%) translateY(-10px) scale(0.32);
      pointer-events: none;
    }

    /* Rotating Seasonal Weather Effects */
    .season-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 2;
    }
    .season-tint {
      position: absolute;
      inset: 0;
      opacity: 0;
      transition: opacity 1.4s ease, background 1.4s ease;
    }
    .season-snow .season-tint {
      opacity: 1;
      background: radial-gradient(circle at 50% 0%, rgba(224, 236, 240, 0.12), transparent 65%);
    }
    .season-autumn .season-tint {
      opacity: 1;
      background: radial-gradient(circle at 30% 10%, rgba(245, 165, 92, 0.13), rgba(194, 110, 56, 0.06) 60%, transparent 80%);
    }

    .weather-group {
      position: absolute;
      inset: 0;
      opacity: 0;
      transition: opacity 1.1s ease;
    }
    .season-snow .snow-group,
    .season-autumn .leaf-group {
      opacity: 1;
    }

    .snow-flake {
      position: absolute;
      top: -8%;
      border-radius: 50%;
      background: rgba(244, 248, 250, 0.88);
      box-shadow: 0 0 8px rgba(244, 248, 250, 0.55);
      animation-name: snowFall;
      animation-timing-function: linear;
      animation-iteration-count: infinite;
    }
    @keyframes snowFall {
      0%   { transform: translate(0, 0); opacity: 0; }
      12%  { opacity: 0.9; }
      50%  { transform: translate(32px, 54vh); opacity: 0.85; }
      100% { transform: translate(-24px, 112vh); opacity: 0; }
    }

    .autumn-leaf {
      position: absolute;
      top: -8%;
      border-radius: 80% 0 80% 0;
      background: linear-gradient(135deg, #F5A55C, #C86D3B);
      box-shadow: 0 0 8px rgba(245, 165, 92, 0.35);
      opacity: 0.78;
      animation-name: leafDrift;
      animation-timing-function: ease-in-out;
      animation-iteration-count: infinite;
    }
    @keyframes leafDrift {
      0%   { transform: translate(0, 0) rotate(0deg); opacity: 0; }
      12%  { opacity: 0.85; }
      45%  { transform: translate(60px, 46vh) rotate(180deg); opacity: 0.8; }
      75%  { transform: translate(-20px, 80vh) rotate(310deg); opacity: 0.65; }
      100% { transform: translate(45px, 114vh) rotate(440deg); opacity: 0; }
    }

    .season-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 7px 13px; border-radius: 999px; cursor: pointer;
      background: rgba(245, 165, 92, 0.11);
      border: 1px solid rgba(245, 165, 92, 0.30);
      color: #F8D8A8; font-family: 'Inter', sans-serif;
      font-size: 13px; font-weight: 500;
      transition: background 180ms ease, border-color 180ms ease;
    }
    .season-pill:hover {
      background: rgba(245, 165, 92, 0.20);
      border-color: #F5A55C;
    }
    .season-pill .material-icons-round { font-size: 16px; color: #F5A55C; }

    /* Top Bar */
    .top-bar {
      position: relative;
      z-index: 10;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px 40px 0;
    }
    .brand-lockup { display: flex; align-items: center; gap: 12px; }
    .brand-mark {
      width: 38px; height: 38px; border-radius: 10px;
      background: #F5A55C; color: #0E1613;
      display: flex; align-items: center; justify-content: center;
      font-family: 'Space Grotesk', sans-serif; font-size: 22px; font-weight: 700;
      box-shadow: 0 0 20px rgba(245, 165, 92, 0.35);
    }
    .brand-name {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 22px; font-weight: 700; color: #F4F1EA; letter-spacing: -0.02em;
    }
    .top-right { display: flex; align-items: center; gap: 12px; }
    .sys-pill {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 7px 14px; border-radius: 999px;
      background: rgba(127, 224, 184, 0.10);
      border: 1px solid rgba(127, 224, 184, 0.28);
      color: #9DF0CE; font-size: 13px; font-weight: 500;
    }
    .live-dot {
      width: 7px; height: 7px; border-radius: 50%;
      background: #7FE0B8; box-shadow: 0 0 10px #7FE0B8;
      animation: livePulse 2s ease-in-out infinite;
    }
    @keyframes livePulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.85); }
    }
    .help-wrap { position: relative; }
    .help-link {
      border: 1px solid rgba(244, 241, 234, 0.18);
      background: rgba(255, 255, 255, 0.04);
      color: #F4F1EA; font-size: 14px; font-weight: 500;
      padding: 8px 16px; border-radius: 999px; cursor: pointer;
      transition: background 180ms ease, border-color 180ms ease;
    }
    .help-link:hover { background: rgba(245, 165, 92, 0.14); border-color: #F5A55C; }
    .help-popover {
      position: absolute; right: 0; top: calc(100% + 10px); width: 270px;
      padding: 12px 14px; border-radius: 12px;
      background: #16221D; border: 1px solid rgba(244, 241, 234, 0.18);
      color: #E7E2D8; font-size: 13px; line-height: 1.5;
      box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
    }
    .help-cta {
      display: inline-block; margin-top: 8px; color: #F5A55C; font-weight: 600; font-size: 13px;
    }
    .help-cta:hover { text-decoration: underline; }

    /* Main Stage */
    .stage {
      position: relative;
      z-index: 5;
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 460px;
      align-items: center;
      gap: 24px;
      padding: 0 48px 18px;
      max-width: 1440px;
      width: 100%;
      margin: 0 auto;
      box-sizing: border-box;
    }

    .map-zone {
      position: relative;
      height: calc(100vh - 130px);
      max-height: 670px;
      display: grid;
      grid-template-columns: minmax(290px, 370px) 1fr;
      align-items: center;
      gap: 12px;
    }
    .hero-left-col {
      position: relative;
      z-index: 4;
      display: flex;
      flex-direction: column;
      gap: 16px;
      animation: cardIn 550ms cubic-bezier(0.22, 1, 0.36, 1) both 160ms;
    }
    .headline-wrap {
      pointer-events: none;
    }
    .hero-kicker {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 12px; font-weight: 600; letter-spacing: 0.08em;
      color: #7FE0B8; margin-bottom: 10px;
    }
    .hero-kicker .material-icons-round { font-size: 16px; }
    .headline-wrap h1 {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 50px;
      font-weight: 700;
      line-height: 1.03;
      letter-spacing: -0.03em;
      color: #F4F1EA;
      margin: 0;
    }
    .headline-wrap h1 span {
      color: #F5A55C;
    }
    .hero-sub {
      margin: 10px 0 0;
      font-size: 14px;
      line-height: 1.5;
      color: #B8C2BC;
    }

    /* Compact KPI strip */
    .stat-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .mini-stat {
      padding: 10px 10px;
      border-radius: 12px;
      background: rgba(22, 34, 29, 0.62);
      border: 1px solid rgba(244, 241, 234, 0.11);
      backdrop-filter: blur(8px);
    }
    .mini-stat strong {
      display: block;
      font-family: 'Space Grotesk', sans-serif;
      font-size: 20px; font-weight: 700; color: #F5A55C; line-height: 1.1;
    }
    .mini-stat span {
      font-size: 11.5px; color: #A8B3AC;
    }

    /* Rich Multi-Layer Animated Logistics Scene */
    .courier-scene {
      position: relative;
      border-radius: 16px;
      background: #0D1613;
      border: 1px solid rgba(244, 241, 234, 0.12);
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.42);
      overflow: visible;
    }
    .scene-tag {
      position: absolute; top: 9px; left: 11px; z-index: 3;
      display: inline-flex; align-items: center; gap: 6px;
      padding: 3px 9px; border-radius: 999px;
      background: rgba(14, 22, 19, 0.72);
      border: 1px solid rgba(244, 241, 234, 0.14);
      font-size: 9.5px; font-weight: 700; letter-spacing: 0.08em; color: #9DF0CE;
    }
    .tiny-pulse {
      width: 6px; height: 6px; border-radius: 50%;
      background: #7FE0B8; box-shadow: 0 0 8px #7FE0B8;
      animation: livePulse 1.8s ease-in-out infinite;
    }
    .courier-svg {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 15px;
    }
    .star { animation: twinkle 2.8s ease-in-out infinite alternate; }
    .star.s2 { animation-delay: 0.9s; }
    .star.s3 { animation-delay: 1.7s; }
    @keyframes twinkle {
      from { opacity: 0.25; }
      to   { opacity: 0.95; }
    }
    .cloud.c1 { animation: drift 22s linear infinite; }
    .cloud.c2 { animation: drift 28s linear infinite reverse; }
    @keyframes drift {
      0%   { transform: translateX(-20px); }
      50%  { transform: translateX(35px); }
      100% { transform: translateX(-20px); }
    }
    .steam { animation: steamRise 3.2s ease-out infinite; }
    .steam.st2 { animation-delay: 1.0s; }
    .steam.st3 { animation-delay: 2.0s; }
    @keyframes steamRise {
      0%   { transform: translateY(0) scale(0.7); opacity: 0.28; }
      100% { transform: translateY(-22px) translateX(10px) scale(1.7); opacity: 0; }
    }
    .drone-flight {
      animation: droneCruise 9s ease-in-out infinite;
    }
    @keyframes droneCruise {
      0%   { transform: translate(-40px, 28px); opacity: 0; }
      10%  { opacity: 1; }
      50%  { transform: translate(195px, 18px); opacity: 1; }
      90%  { opacity: 1; }
      100% { transform: translate(430px, 32px); opacity: 0; }
    }
    .rotor {
      transform-origin: 18px 12px;
      animation: rotorPulse 0.14s linear infinite alternate;
    }
    @keyframes rotorPulse {
      from { transform: scaleX(0.55); opacity: 0.25; }
      to   { transform: scaleX(1.1);  opacity: 0.65; }
    }
    .bg-truck {
      animation: truckDrive 11s linear infinite;
    }
    @keyframes truckDrive {
      0%   { transform: translateX(460px); }
      100% { transform: translateX(-110px); }
    }
    .road-dash {
      animation: dashScroll 0.85s linear infinite;
    }
    @keyframes dashScroll {
      from { stroke-dashoffset: 0; }
      to   { stroke-dashoffset: -22; }
    }
    .bike-rider {
      animation: rideAcross 5.2s cubic-bezier(0.32, 0.04, 0.48, 0.96) infinite;
    }
    @keyframes rideAcross {
      0%   { transform: translateX(26px);  opacity: 0; }
      8%   { transform: translateX(48px);  opacity: 1; }
      72%  { transform: translateX(308px); opacity: 1; }
      82%  { transform: translateX(332px) scale(0.9); opacity: 0; }
      100% { transform: translateX(26px);  opacity: 0; }
    }
    .bike-bob {
      animation: bikeBounce 0.30s ease-in-out infinite alternate;
    }
    @keyframes bikeBounce {
      from { transform: translateY(0px); }
      to   { transform: translateY(-2px); }
    }
    .wheel-spin {
      animation: spinWheel 0.45s linear infinite;
    }
    @keyframes spinWheel {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    .puff {
      animation: puffFade 0.85s ease-out infinite;
    }
    .puff.p2 { animation-delay: 0.25s; }
    .puff.p3 { animation-delay: 0.52s; }
    @keyframes puffFade {
      0%   { transform: translate(0, 0) scale(0.6); opacity: 0.72; }
      100% { transform: translate(-16px, -5px) scale(1.6); opacity: 0; }
    }
    .arrival-ripple {
      transform-origin: 20px 46px;
      opacity: 0;
      animation: arrivePulse 5.2s ease-out infinite;
    }
    .arrival-ripple.delay {
      animation-delay: 0.2s;
    }
    @keyframes arrivePulse {
      0%, 73%   { transform: scale(0.4); opacity: 0; }
      78%       { transform: scale(1.1); opacity: 0.9; }
      95%       { transform: scale(3.4); opacity: 0; }
      100%      { transform: scale(0.4); opacity: 0; }
    }
    .delivered-pop {
      transform-origin: 20px -6px;
      opacity: 0;
      animation: checkPop 5.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes checkPop {
      0%, 74%   { opacity: 0; transform: translateY(6px) scale(0.45); }
      81%       { opacity: 1; transform: translateY(-6px) scale(1.06); }
      91%       { opacity: 1; transform: translateY(-6px) scale(1); }
      98%, 100% { opacity: 0; transform: translateY(-16px) scale(0.85); }
    }

    .map-box {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Bottom Strip */
    .bottom-strip {
      position: relative; z-index: 8;
      display: flex; align-items: center; gap: 16px;
      padding: 10px 40px 14px;
      border-top: 1px solid rgba(244, 241, 234, 0.08);
      background: rgba(14, 22, 19, 0.65);
      backdrop-filter: blur(8px);
      font-size: 12.5px; color: #B4C0B9;
    }
    .strip-item { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    .strip-item .material-icons-round { font-size: 16px; color: #F5A55C; }
    .strip-sep { width: 1px; height: 14px; background: rgba(244, 241, 234, 0.14); }
    .strip-note { margin-left: auto; font-size: 12px; color: #8F9E96; font-style: italic; }

    /* Frosted Glass Sign-In Card */
    .card-zone {
      display: flex;
      justify-content: center;
      animation: cardIn 650ms cubic-bezier(0.22, 1, 0.36, 1) both 520ms;
    }
    @keyframes cardIn {
      from { opacity: 0; transform: translateY(16px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .glass-card {
      width: 100%;
      max-width: 440px;
      padding: 32px 32px 26px;
      border-radius: 20px;
      background: rgba(22, 34, 29, 0.72);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(244, 241, 234, 0.16);
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.52);
    }
    .glass-card.shake {
      animation: errShake 380ms ease;
    }
    @keyframes errShake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-7px); }
      40% { transform: translateX(7px); }
      60% { transform: translateX(-5px); }
      80% { transform: translateX(5px); }
    }

    .card-head h2 {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 32px; font-weight: 700; color: #F4F1EA; margin: 0 0 6px;
    }
    .card-head p {
      font-size: 16px; color: #C5C0B6; margin: 0 0 22px;
    }

    .banner {
      display: flex; align-items: flex-start; gap: 8px;
      padding: 11px 14px; border-radius: 10px;
      font-size: 14px; line-height: 1.4; margin-bottom: 16px;
    }
    .banner .material-icons-round { font-size: 18px; margin-top: 1px; }
    .banner.error { background: rgba(235, 110, 95, 0.15); border: 1px solid rgba(235, 110, 95, 0.45); color: #FFD2CC; }
    .banner.locked { background: rgba(245, 165, 92, 0.16); border: 1px solid rgba(245, 165, 92, 0.5); color: #FFE1C2; }
    .banner.warn { background: rgba(127, 224, 184, 0.14); border: 1px solid rgba(127, 224, 184, 0.45); color: #C9F5E3; }

    /* Floating-Label 56px Inputs */
    .float-field {
      position: relative;
      height: 56px;
      margin-bottom: 6px;
      border-radius: 12px;
      background: rgba(14, 22, 19, 0.72);
      border: 1px solid rgba(244, 241, 234, 0.22);
      transition: border-color 180ms ease, box-shadow 180ms ease;
    }
    .float-field:focus-within {
      border-color: #F5A55C;
      box-shadow: 0 0 0 3px rgba(245, 165, 92, 0.25);
    }
    .float-field.invalid {
      border-color: #EB6E5F;
    }
    .lead-ico {
      position: absolute; left: 16px; top: 50%; transform: translateY(-50%);
      font-size: 20px; color: #B8B2A7; pointer-events: none;
    }
    .float-field input {
      width: 100%; height: 100%; box-sizing: border-box;
      background: transparent; border: none; outline: none;
      color: #F4F1EA; font-family: 'Inter', sans-serif; font-size: 16px;
      padding: 18px 16px 2px 48px;
    }
    .float-field input.pw-input { padding-right: 48px; }
    .float-field label {
      position: absolute; left: 48px; top: 50%; transform: translateY(-50%);
      font-size: 15px; color: #B8B2A7; pointer-events: none;
      transition: top 160ms ease, font-size 160ms ease, color 160ms ease;
    }
    .float-field:focus-within label,
    .float-field.has-val label {
      top: 13px;
      font-size: 13px;
      color: #F5A55C;
    }
    .pw-toggle {
      position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
      border: none; background: transparent; color: #B8B2A7;
      padding: 6px; border-radius: 8px; cursor: pointer; display: flex;
    }
    .pw-toggle:hover { color: #F4F1EA; background: rgba(255, 255, 255, 0.08); }
    .field-err {
      display: block; font-size: 13px; color: #FFB3A8; margin: 2px 0 12px 4px;
    }

    .meta-row {
      display: flex; justify-content: space-between; align-items: center;
      margin: 14px 0 20px; font-size: 14px;
    }
    .remember { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; color: #E2DDD3; }
    .remember input { width: 16px; height: 16px; accent-color: #F5A55C; }
    .forgot-link {
      border: none; background: transparent; padding: 0;
      color: #F5A55C; font-size: 14px; font-weight: 500; cursor: pointer;
    }
    .forgot-link:hover { text-decoration: underline; }

    .amber-btn {
      width: 100%; height: 54px; border: none; border-radius: 12px;
      background: #F5A55C; color: #0E1613;
      font-family: 'Space Grotesk', sans-serif; font-size: 17px; font-weight: 700;
      display: inline-flex; align-items: center; justify-content: center; gap: 10px;
      cursor: pointer; box-shadow: 0 10px 26px rgba(245, 165, 92, 0.28);
      transition: background 180ms ease, transform 180ms ease;
    }
    .amber-btn:hover:not(:disabled) { background: #FFB873; transform: translateY(-1px); }
    .amber-btn:disabled { background: #8E7358; color: #1A140F; cursor: not-allowed; box-shadow: none; }

    .spinner {
      width: 18px; height: 18px; border-radius: 50%;
      border: 2.5px solid rgba(14, 22, 19, 0.3);
      border-top-color: #0E1613;
      animation: spin 700ms linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .demo-wrap {
      margin-top: 20px; padding-top: 16px;
      border-top: 1px solid rgba(244, 241, 234, 0.12);
    }
    .demo-label {
      font-size: 13px; color: #B8B2A7; margin-bottom: 10px; font-weight: 500;
    }
    .chip-row { display: flex; flex-wrap: wrap; gap: 7px; }
    .role-chip {
      border: 1px solid rgba(244, 241, 234, 0.2);
      background: rgba(255, 255, 255, 0.05);
      color: #F4F1EA; font-size: 13px; font-weight: 500;
      padding: 6px 11px; border-radius: 999px; cursor: pointer;
      transition: background 160ms ease, border-color 160ms ease;
    }
    .role-chip:hover { background: rgba(245, 165, 92, 0.18); border-color: #F5A55C; }

    @media (prefers-reduced-motion: reduce) {
      .ctrl-canvas, .card-zone, .hero-left-col, .glass-card.shake, .spinner, .live-dot,
      .road-dash, .bike-rider, .bike-bob, .wheel-spin, .puff, .arrival-ripple, .delivered-pop,
      .star, .cloud, .steam, .drone-flight, .rotor, .bg-truck, .tiny-pulse,
      .horizon-grid, .radar-ring, .p-dot, .snow-flake, .autumn-leaf {
        animation: none;
      }
      .season-layer { display: none; }
      .bike-rider { transform: translateX(170px); opacity: 1; }
      .bg-truck { transform: translateX(220px); opacity: 0.8; }
      .drone-flight { transform: translate(185px, 20px); opacity: 1; }
    }

    @media (max-width: 1220px) {
      .stage { grid-template-columns: 1fr 420px; padding: 0 24px 14px; }
      .map-zone { grid-template-columns: 290px 1fr; }
      .headline-wrap h1 { font-size: 42px; }
      .strip-note { display: none; }
    }

    @media (max-width: 960px) {
      .ctrl-canvas {
        min-height: 100vh;
        height: auto;
        overflow-x: hidden;
        overflow-y: auto;
      }
      .top-bar {
        padding: 14px 16px 8px;
        flex-wrap: wrap;
        gap: 10px;
      }
      .brand-name { font-size: 19px; }
      .brand-mark { width: 34px; height: 34px; font-size: 19px; }
      .top-right { gap: 8px; }
      .sys-pill { display: none; }
      .season-pill { padding: 6px 10px; font-size: 12px; }
      .help-link { padding: 6px 12px; font-size: 12.5px; }
      .hud-mark { display: none; }
      .radar-wrap { width: 420px; height: 420px; left: 50%; top: 38%; opacity: 0.65; }

      .stage {
        grid-template-columns: 1fr;
        gap: 24px;
        padding: 18px 16px 24px;
        align-content: start;
      }
      .card-zone {
        order: 1;
        z-index: 6;
        width: 100%;
      }
      .glass-card {
        max-width: 100%;
        padding: 26px 20px 22px;
        box-sizing: border-box;
      }
      .card-head h2 { font-size: 26px; }
      .card-head p { font-size: 14.5px; margin-bottom: 18px; }

      /* Keep ALL features visible right below the Sign-In Card */
      .map-zone {
        order: 2;
        position: relative;
        height: auto;
        max-height: none;
        display: flex;
        flex-direction: column;
        gap: 20px;
        z-index: 5;
      }
      .hero-left-col {
        display: flex;
        width: 100%;
        gap: 14px;
      }
      .headline-wrap { text-align: center; }
      .hero-kicker { justify-content: center; }
      .headline-wrap h1 { font-size: 36px; }
      .hero-sub { font-size: 13.5px; max-width: 420px; margin: 8px auto 0; }
      .stat-grid { gap: 8px; }
      .mini-stat { text-align: center; padding: 10px 6px; }
      .mini-stat strong { font-size: 18px; }
      .mini-stat span { font-size: 10.5px; }

      .map-box {
        width: 100%;
        height: 360px;
        border-radius: 16px;
        background: rgba(16, 26, 22, 0.55);
        border: 1px solid rgba(244, 241, 234, 0.10);
        padding: 8px;
        box-sizing: border-box;
      }

      .bottom-strip {
        flex-wrap: wrap;
        justify-content: center;
        gap: 10px 14px;
        padding: 12px 16px 18px;
        font-size: 12px;
      }
      .strip-sep { display: none; }
      .strip-note {
        margin-left: 0;
        width: 100%;
        text-align: center;
        font-size: 11px;
      }
    }

    @media (max-width: 440px) {
      .season-pill span:last-child { display: none; }
      .season-pill { padding: 7px; }
      .headline-wrap h1 { font-size: 30px; }
      .map-box { height: 290px; }
      .chip-row { gap: 6px; }
      .role-chip { font-size: 12px; padding: 5px 9px; }
    }
  `]
})
export class LoginComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly isDev = !environment.production;
  readonly helpOpen = signal(false);
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly isLocked = signal(false);
  readonly sessionExpired = signal(false);
  readonly shakeCard = signal(false);

  private readonly seasons: Array<'snow' | 'autumn' | 'clear'> = ['snow', 'autumn', 'clear'];
  private seasonTimer: ReturnType<typeof setInterval> | null = null;
  readonly currentSeason = signal<'snow' | 'autumn' | 'clear'>('snow');

  readonly cardSnowPuffs = Array.from({ length: 18 }, (_, i) => ({
    left: 4 + (i * 92) / 17,
    w: 28 + ((i * 11) % 18),
    h: 11 + ((i * 7) % 10)
  }));
  readonly sceneSnowPuffs = Array.from({ length: 16 }, (_, i) => ({
    left: 4 + (i * 92) / 15,
    w: 26 + ((i * 9) % 16),
    h: 9 + ((i * 5) % 9)
  }));
  readonly miniSnowPuffs = Array.from({ length: 6 }, (_, i) => ({
    left: 8 + (i * 84) / 5,
    w: 20 + ((i * 5) % 10),
    h: 8 + ((i * 3) % 5)
  }));

  readonly clearedCard = signal<Set<number>>(new Set());
  readonly clearedScene = signal<Set<number>>(new Set());
  readonly clearedMini = signal<Set<string>>(new Set());

  brushSnow(zone: 'card' | 'scene' | 'mini', key: number | string): void {
    if (this.currentSeason() !== 'snow') return;
    if (zone === 'card') {
      const next = new Set(this.clearedCard());
      next.add(key as number);
      this.clearedCard.set(next);
    } else if (zone === 'scene') {
      const next = new Set(this.clearedScene());
      next.add(key as number);
      this.clearedScene.set(next);
    } else {
      const next = new Set(this.clearedMini());
      next.add(key as string);
      this.clearedMini.set(next);
    }
  }

  private resetSnow(): void {
    this.clearedCard.set(new Set());
    this.clearedScene.set(new Set());
    this.clearedMini.set(new Set());
  }

  readonly weatherParticles = Array.from({ length: 34 }, (_, i) => ({
    left: (i * 29 + 7) % 100,
    delay: -((i * 1.37) % 8),
    snowDur: 5.5 + (i % 6) * 1.1,
    size: 3 + (i % 4) * 1.6,
    leafDur: 7.5 + (i % 5) * 1.3,
    leafW: 8 + (i % 3) * 4,
    leafH: 6 + (i % 3) * 2
  }));

  seasonLabel(): string {
    switch (this.currentSeason()) {
      case 'snow': return 'Winter Snow';
      case 'autumn': return 'Autumn Breeze';
      default: return 'Clear Night';
    }
  }

  seasonIcon(): string {
    switch (this.currentSeason()) {
      case 'snow': return 'ac_unit';
      case 'autumn': return 'eco';
      default: return 'nights_stay';
    }
  }

  nextSeason(): void {
    const idx = this.seasons.indexOf(this.currentSeason());
    const next = this.seasons[(idx + 1) % this.seasons.length];
    this.currentSeason.set(next);
    if (next === 'snow') {
      this.resetSnow();
    }
  }

  readonly demoAccounts: DemoAccount[] = [
    { label: 'Admin User',      role: 'ADMIN',      email: 'admin@procureflow.local',       password: 'Admin@1234' },
    { label: 'Priya Deshmukh',  role: 'MANAGER',    email: 'manager@procureflow.local',     password: 'Manager@1234' },
    { label: 'Siddharth Joshi', role: 'EXECUTIVE',  email: 'executive@procureflow.local',   password: 'Exec@1234' },
    { label: 'Ananya Kulkarni', role: 'DATA_ADMIN', email: 'dataadmin@procureflow.local',   password: 'DataAdmin@1234' },
    { label: 'Rohan Patil',     role: 'REQUESTER',  email: 'rohan.patil@procureflow.local', password: 'Requester@1234' },
    { label: 'Deepa Nair',      role: 'REQUESTER',  email: 'deepa.nair@procureflow.local',  password: 'Requester@1234' }
  ];

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    rememberMe: [true]
  });

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
      return;
    }
    this.sessionExpired.set(this.route.snapshot.queryParamMap.get('expired') === '1');
    this.seasonTimer = setInterval(() => this.nextSeason(), 8000);
  }

  ngOnDestroy(): void {
    if (this.seasonTimer) {
      clearInterval(this.seasonTimer);
      this.seasonTimer = null;
    }
  }

  showError(field: string): boolean {
    const c = this.form.get(field);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  fillDemo(d: DemoAccount): void {
    this.form.patchValue({ email: d.email, password: d.password });
    this.errorMessage.set('');
    this.isLocked.set(false);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    this.isLocked.set(false);
    this.sessionExpired.set(false);

    const { email, password, rememberMe } = this.form.getRawValue();
    this.auth.login(email, password, rememberMe).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.toast.success(`Welcome back, ${res.user.fullName}.`, 'Signed in');
        this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as Partial<ApiErrorResponse> | null;
        this.isLocked.set(err.status === 423);
        this.errorMessage.set(
          body?.message ||
          (err.status === 0
            ? 'Cannot reach the procurement server on port 8080.'
            : 'Invalid email or password.')
        );
        this.shakeCard.set(false);
        setTimeout(() => this.shakeCard.set(true), 10);
      }
    });
  }
}
