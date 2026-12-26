import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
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
  imports: [CommonModule, ReactiveFormsModule, LoginMap3dComponent],
  template: `
    <div class="ctrl-canvas">
      <div class="dot-grid" aria-hidden="true"></div>
      <div class="warm-glow" aria-hidden="true"></div>

      <!-- Top Bar -->
      <header class="top-bar">
        <div class="brand-lockup">
          <div class="brand-mark">P</div>
          <span class="brand-name">ProcureFlow</span>
        </div>

        <div class="help-wrap">
          <button type="button" class="help-link" (click)="helpOpen.set(!helpOpen())">
            Need help?
          </button>
          <div class="help-popover" *ngIf="helpOpen()">
            For password resets or account access, please contact your system administrator.
          </div>
        </div>
      </header>

      <!-- Main Canvas Layout -->
      <main class="stage">
        <section class="map-zone">
          <div class="headline-wrap">
            <h1>Every order,<br><span>in motion.</span></h1>
          </div>
          <div class="map-box">
            <app-login-map-3d></app-login-map-3d>
          </div>
        </section>

        <!-- Floating Frosted-Glass Sign-In Card -->
        <section class="card-zone">
          <div class="glass-card" [class.shake]="shakeCard()">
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
      background-image: radial-gradient(rgba(244, 241, 234, 0.08) 1px, transparent 1px);
      background-size: 28px 28px;
      pointer-events: none;
    }
    .warm-glow {
      position: absolute;
      left: 18%;
      top: 50%;
      width: 680px;
      height: 680px;
      transform: translate(-50%, -50%);
      background: radial-gradient(circle, rgba(245, 165, 92, 0.16) 0%, rgba(127, 224, 184, 0.05) 45%, transparent 72%);
      pointer-events: none;
    }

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
      height: calc(100vh - 96px);
      max-height: 700px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
    }
    .headline-wrap {
      position: absolute;
      left: 0;
      top: 10%;
      z-index: 4;
      max-width: 390px;
      pointer-events: none;
    }
    .headline-wrap h1 {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 56px;
      font-weight: 700;
      line-height: 1.04;
      letter-spacing: -0.03em;
      color: #F4F1EA;
      margin: 0;
    }
    .headline-wrap h1 span {
      color: #F5A55C;
    }
    .map-box {
      width: 82%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
    }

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
      .ctrl-canvas, .card-zone, .glass-card.shake, .spinner { animation: none; }
    }

    @media (max-width: 1120px) {
      .stage { grid-template-columns: 1fr 420px; padding: 0 24px 18px; }
      .headline-wrap h1 { font-size: 42px; }
    }

    @media (max-width: 960px) {
      .top-bar { padding: 16px 20px 0; }
      .stage {
        grid-template-columns: 1fr;
        padding: 20px 16px 32px;
        align-content: center;
      }
      .card-zone { order: 1; z-index: 6; }
      .map-zone {
        position: fixed; inset: 0; height: 100vh; max-height: none;
        opacity: 0.18; pointer-events: none; z-index: 1; justify-content: center;
      }
      .headline-wrap { display: none; }
      .map-box { width: 100%; }
      .glass-card { padding: 26px 22px; }
    }
  `]
})
export class LoginComponent implements OnInit {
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
