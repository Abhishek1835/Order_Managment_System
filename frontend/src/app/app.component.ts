import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { routeFadeSlide } from './core/animations/route.animations';
import { UserRole } from './core/models/auth.models';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { ToastContainerComponent } from './shared/components/toast-container.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles: UserRole[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ToastContainerComponent],
  animations: [routeFadeSlide],
  template: `
    <ng-container *ngIf="isLoginPage(); else appShell">
      <router-outlet></router-outlet>
    </ng-container>

    <ng-template #appShell>
      <div class="shell" [class.mobile-open]="mobileMenuOpen()">
        <div class="mobile-backdrop" *ngIf="mobileMenuOpen()" (click)="mobileMenuOpen.set(false)"></div>

        <aside class="sidebar">
          <div class="brand">
            <div class="brand-mark">P</div>
            <div class="brand-text">
              <strong>ProcureFlow</strong>
              <span>Order Management</span>
            </div>
          </div>

          <nav class="nav-list" aria-label="Main navigation">
            <a *ngFor="let item of visibleNavItems()"
               [routerLink]="item.route"
               routerLinkActive="active"
               (click)="mobileMenuOpen.set(false)"
               class="nav-item">
              <span class="material-icons-round nav-icon">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </a>
          </nav>

          <div class="sidebar-footer">
            <a routerLink="/style-guide" class="subtle-link" (click)="mobileMenuOpen.set(false)">
              <span class="material-icons-round">palette</span>
              <span>Design System</span>
            </a>
          </div>
        </aside>

        <div class="main-area">
          <header class="topbar">
            <button type="button" class="menu-toggle" (click)="mobileMenuOpen.set(!mobileMenuOpen())" aria-label="Toggle navigation">
              <span class="material-icons-round">menu</span>
            </button>
            <div class="topbar-meta">
              <span class="topbar-badge">Manufacturing Procurement</span>
            </div>
            <div class="topbar-actions">
              <a *ngIf="auth.hasRole('ADMIN', 'REQUESTER')" routerLink="/requisitions/new" class="btn-secondary-soft top-btn">
                <span class="material-icons-round">add</span>
                <span>New Requisition</span>
              </a>
              <a *ngIf="auth.hasRole('ADMIN', 'EXECUTIVE')" routerLink="/purchase-orders/new" class="btn-primary-soft top-btn">
                <span class="material-icons-round">receipt_long</span>
                <span>Create PO</span>
              </a>

              <button type="button"
                      class="theme-toggle-btn"
                      (click)="themeService.toggle()"
                      [attr.aria-label]="themeService.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
                      [title]="themeService.theme() === 'dark' ? 'Switch to Light (Cream) theme' : 'Switch to Dark (Control Room) theme'">
                <span class="material-icons-round">{{ themeService.theme() === 'dark' ? 'light_mode' : 'dark_mode' }}</span>
                <span class="theme-label">{{ themeService.theme() === 'dark' ? 'Light' : 'Dark' }}</span>
              </button>

              <div class="user-menu-wrap" *ngIf="auth.currentUser() as u">
                <button type="button" class="user-trigger" (click)="userMenuOpen.set(!userMenuOpen())">
                  <span class="user-avatar">{{ u.fullName.charAt(0).toUpperCase() }}</span>
                  <span class="user-meta">
                    <strong>{{ u.fullName }}</strong>
                    <small>{{ u.role }}</small>
                  </span>
                  <span class="material-icons-round caret">expand_more</span>
                </button>
                <div class="user-dropdown" *ngIf="userMenuOpen()" (click)="userMenuOpen.set(false)">
                  <a routerLink="/profile" class="dd-item">
                    <span class="material-icons-round">person_outline</span> Profile &amp; Password
                  </a>
                  <a *ngIf="auth.hasRole('ADMIN')" routerLink="/users" class="dd-item">
                    <span class="material-icons-round">group</span> Manage Users
                  </a>
                  <button type="button" class="dd-item logout" (click)="auth.logout()">
                    <span class="material-icons-round">logout</span> Sign Out
                  </button>
                </div>
              </div>
            </div>
          </header>

          <main class="content" [@routeFadeSlide]="prepareRoute(outlet)">
            <router-outlet #outlet="outlet"></router-outlet>
          </main>
        </div>
      </div>
    </ng-template>

    <app-toast-container></app-toast-container>
  `,
  styles: [`
    .shell {
      display: flex; min-height: 100vh; background-color: var(--bg);
      background-image: var(--shell-bg-image);
      background-size: var(--shell-bg-size);
      transition: background-color 220ms ease;
    }
    .sidebar {
      width: var(--sidebar-width); flex-shrink: 0; background: var(--sidebar-bg);
      backdrop-filter: blur(12px);
      border-right: 1px solid var(--border); display: flex; flex-direction: column;
      padding: var(--space-5) var(--space-4); position: sticky; top: 0; height: 100vh;
      box-sizing: border-box; z-index: 40; transition: transform var(--duration-base) var(--ease-out), background-color 220ms ease;
    }
    .brand { display: flex; align-items: center; gap: 12px; padding: 4px 8px var(--space-5); border-bottom: 1px solid var(--border); margin-bottom: var(--space-4); }
    .brand-mark { width: 38px; height: 38px; border-radius: 12px; background: var(--primary); color: var(--text-inverse); display: flex; align-items: center; justify-content: center; font-family: var(--font-display); font-size: 20px; font-weight: 700; box-shadow: var(--primary-glow); }
    .brand-text strong { display: block; font-family: var(--font-display); font-size: 18px; color: var(--text); line-height: 1.15; }
    .brand-text span { font-size: 11px; color: var(--text-muted); letter-spacing: 0.04em; text-transform: uppercase; }
    .nav-list { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .nav-item { display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: var(--radius-pill); color: var(--text-muted); font-size: var(--text-sm); font-weight: 500; transition: background-color 180ms ease, color 180ms ease, box-shadow 180ms ease; }
    .nav-item:hover { background: var(--surface-hover); color: var(--text); }
    .nav-item.active { background: var(--primary); color: var(--text-inverse); font-weight: 600; box-shadow: var(--primary-glow); }
    .nav-icon { font-size: 20px; opacity: 0.9; }
    .sidebar-footer { border-top: 1px solid var(--border); padding-top: var(--space-3); }
    .subtle-link { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: var(--radius-input); font-size: var(--text-xs); color: var(--text-muted); }
    .subtle-link:hover { background: var(--surface-hover); color: var(--text); }
    .subtle-link .material-icons-round { font-size: 18px; }
    .main-area { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .topbar {
      height: var(--topbar-height); background: var(--topbar-bg); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border); padding: 0 var(--space-6);
      display: flex; align-items: center; gap: var(--space-3); position: sticky; top: 0; z-index: 20;
      transition: background-color 220ms ease;
    }
    .theme-toggle-btn {
      display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px;
      border-radius: var(--radius-pill); border: 1px solid var(--border-strong);
      background: var(--btn-secondary-bg); color: var(--text); cursor: pointer;
      font-family: var(--font-body); font-size: 12px; font-weight: 600;
      transition: background-color 180ms ease, border-color 180ms ease, transform 180ms ease;
    }
    .theme-toggle-btn:hover { background: var(--surface-hover); border-color: var(--primary); transform: translateY(-1px); }
    .theme-toggle-btn .material-icons-round { font-size: 17px; color: var(--primary); }
    .menu-toggle { display: none; background: var(--surface); border: 1px solid var(--border-strong); color: var(--text); border-radius: var(--radius-input); padding: 6px; cursor: pointer; }
    .topbar-meta { flex: 1; }
    .topbar-badge { font-size: var(--text-xs); font-weight: 600; color: var(--text-muted); letter-spacing: 0.04em; text-transform: uppercase; }
    .topbar-actions { display: flex; align-items: center; gap: var(--space-2); }
    .top-btn { padding: 8px 14px; font-size: var(--text-xs); }
    .top-btn .material-icons-round { font-size: 16px; }
    .user-menu-wrap { position: relative; margin-left: 6px; }
    .user-trigger {
      display: inline-flex; align-items: center; gap: 8px; padding: 5px 10px 5px 6px;
      border-radius: var(--radius-pill); border: 1px solid var(--border-strong);
      background: var(--surface); color: var(--text); cursor: pointer;
    }
    .user-trigger:hover { background: var(--surface-alt); }
    .user-avatar {
      width: 28px; height: 28px; border-radius: 50%; background: var(--primary);
      color: var(--text-inverse); display: inline-flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 13px;
    }
    .user-meta { text-align: left; line-height: 1.15; }
    .user-meta strong { display: block; font-size: 12px; }
    .user-meta small { font-size: 10px; color: var(--text-muted); letter-spacing: 0.03em; }
    .caret { font-size: 16px; color: var(--text-muted); }
    .user-dropdown {
      position: absolute; right: 0; top: calc(100% + 8px); min-width: 200px;
      background: var(--surface); border: 1px solid var(--border-strong);
      border-radius: var(--radius-card); box-shadow: var(--shadow-dialog); padding: 6px; z-index: 50;
    }
    .dd-item {
      display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
      padding: 9px 12px; border: none; background: transparent; color: var(--text);
      font-size: var(--text-xs); font-weight: 500; border-radius: 8px; cursor: pointer; text-align: left;
    }
    .dd-item:hover { background: var(--surface-alt); }
    .dd-item.logout { color: var(--accent-blush-text); border-top: 1px solid var(--border); margin-top: 4px; padding-top: 10px; }
    .dd-item .material-icons-round { font-size: 17px; }
    .content { padding: var(--space-6); max-width: 1320px; width: 100%; box-sizing: border-box; margin: 0 auto; }
    .mobile-backdrop { display: none; }
    @media (max-width: 960px) {
      .sidebar { position: fixed; left: 0; top: 0; transform: translateX(-100%); box-shadow: var(--shadow-dialog); }
      .shell.mobile-open .sidebar { transform: translateX(0); }
      .mobile-backdrop { display: block; position: fixed; inset: 0; background: var(--backdrop-warm); z-index: 30; }
      .menu-toggle { display: inline-flex; }
      .topbar { padding: 0 var(--space-4); }
      .topbar-badge, .user-meta, .theme-label { display: none; }
      .content { padding: var(--space-4); }
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly currentUrl = signal(this.router.url);

  readonly isLoginPage = computed(() => this.currentUrl().startsWith('/login'));

  readonly navItems: NavItem[] = [
    { label: 'Dashboard',       route: '/dashboard',       icon: 'space_dashboard', roles: ['ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN', 'REQUESTER'] },
    { label: 'Suppliers',       route: '/suppliers',       icon: 'storefront',      roles: ['ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN'] },
    { label: 'Products',        route: '/products',        icon: 'category',        roles: ['ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN', 'REQUESTER'] },
    { label: 'Requisitions',    route: '/requisitions',    icon: 'assignment',      roles: ['ADMIN', 'MANAGER', 'EXECUTIVE', 'REQUESTER'] },
    { label: 'Quotations',      route: '/quotations',      icon: 'request_quote',   roles: ['ADMIN', 'MANAGER', 'EXECUTIVE'] },
    { label: 'Purchase Orders', route: '/purchase-orders', icon: 'receipt_long',    roles: ['ADMIN', 'MANAGER', 'EXECUTIVE'] },
    { label: 'Delivery Map',    route: '/delivery-map',    icon: 'public',          roles: ['ADMIN', 'MANAGER', 'EXECUTIVE'] },
    { label: 'Users',           route: '/users',           icon: 'manage_accounts', roles: ['ADMIN'] },
    { label: 'Contact Admins',  route: '/contact',         icon: 'support_agent',   roles: ['ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN', 'REQUESTER'] }
  ];

  readonly visibleNavItems = computed(() => {
    const role = this.auth.userRole();
    if (!role) return [];
    return this.navItems.filter((item) => item.roles.includes(role));
  });

  constructor() {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.currentUrl.set(e.urlAfterRedirects);
        this.userMenuOpen.set(false);
      });
  }

  prepareRoute(outlet: RouterOutlet): string {
    return outlet?.activatedRouteData?.['animation'] ?? '';
  }
}
