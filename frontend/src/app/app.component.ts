import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { routeFadeSlide } from './core/animations/route.animations';
import { ToastContainerComponent } from './shared/components/toast-container.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ToastContainerComponent],
  animations: [routeFadeSlide],
  template: `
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
          <a *ngFor="let item of navItems"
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
            <a routerLink="/requisitions/new" class="btn-secondary-soft top-btn">
              <span class="material-icons-round">add</span>
              <span>New Requisition</span>
            </a>
            <a routerLink="/purchase-orders/new" class="btn-primary-soft top-btn">
              <span class="material-icons-round">receipt_long</span>
              <span>Create PO</span>
            </a>
          </div>
        </header>

        <main class="content" [@routeFadeSlide]="prepareRoute(outlet)">
          <router-outlet #outlet="outlet"></router-outlet>
        </main>
      </div>
    </div>

    <app-toast-container></app-toast-container>
  `,
  styles: [`
    .shell {
      display: flex;
      min-height: 100vh;
      background: var(--bg);
    }
    .sidebar {
      width: var(--sidebar-width);
      flex-shrink: 0;
      background: var(--surface-alt);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      padding: var(--space-5) var(--space-4);
      position: sticky;
      top: 0;
      height: 100vh;
      box-sizing: border-box;
      z-index: 40;
      transition: transform var(--duration-base) var(--ease-out);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 4px 8px var(--space-5);
      border-bottom: 1px solid var(--border);
      margin-bottom: var(--space-4);
    }
    .brand-mark {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: var(--primary);
      color: var(--text-inverse);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 700;
      box-shadow: var(--shadow-sm);
    }
    .brand-text strong {
      display: block;
      font-family: var(--font-display);
      font-size: 18px;
      color: var(--text);
      line-height: 1.15;
    }
    .brand-text span {
      font-size: 11px;
      color: var(--text-muted);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .nav-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 14px;
      border-radius: var(--radius-pill);
      color: var(--text);
      font-size: var(--text-sm);
      font-weight: 500;
      transition: background-color var(--duration-fast) ease,
                  color var(--duration-fast) ease,
                  transform var(--duration-fast) ease;
    }
    .nav-item:hover {
      background: var(--surface-hover);
      color: var(--text);
    }
    .nav-item.active {
      background: var(--primary);
      color: var(--text-inverse);
      box-shadow: var(--shadow-sm);
    }
    .nav-icon {
      font-size: 20px;
      opacity: 0.9;
    }
    .sidebar-footer {
      border-top: 1px solid var(--border);
      padding-top: var(--space-3);
    }
    .subtle-link {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: var(--radius-input);
      font-size: var(--text-xs);
      color: var(--text-muted);
    }
    .subtle-link:hover {
      background: var(--surface-hover);
      color: var(--text);
    }
    .subtle-link .material-icons-round {
      font-size: 18px;
    }
    .main-area {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      height: var(--topbar-height);
      background: rgba(250, 246, 239, 0.88);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
      padding: 0 var(--space-6);
      display: flex;
      align-items: center;
      gap: var(--space-3);
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .menu-toggle {
      display: none;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      color: var(--text);
      border-radius: var(--radius-input);
      padding: 6px;
      cursor: pointer;
    }
    .topbar-meta {
      flex: 1;
    }
    .topbar-badge {
      font-size: var(--text-xs);
      font-weight: 600;
      color: var(--text-muted);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .topbar-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }
    .top-btn {
      padding: 8px 14px;
      font-size: var(--text-xs);
    }
    .top-btn .material-icons-round {
      font-size: 16px;
    }
    .content {
      padding: var(--space-6);
      max-width: 1320px;
      width: 100%;
      box-sizing: border-box;
      margin: 0 auto;
    }
    .mobile-backdrop {
      display: none;
    }

    @media (max-width: 960px) {
      .sidebar {
        position: fixed;
        left: 0;
        top: 0;
        transform: translateX(-100%);
        box-shadow: var(--shadow-dialog);
      }
      .shell.mobile-open .sidebar {
        transform: translateX(0);
      }
      .mobile-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        background: var(--backdrop-warm);
        z-index: 30;
      }
      .menu-toggle {
        display: inline-flex;
      }
      .topbar {
        padding: 0 var(--space-4);
      }
      .topbar-badge {
        display: none;
      }
      .content {
        padding: var(--space-4);
      }
    }
  `]
})
export class AppComponent {
  readonly mobileMenuOpen = signal(false);

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'space_dashboard' },
    { label: 'Suppliers', route: '/suppliers', icon: 'storefront' },
    { label: 'Products', route: '/products', icon: 'category' },
    { label: 'Requisitions', route: '/requisitions', icon: 'assignment' },
    { label: 'Quotations', route: '/quotations', icon: 'request_quote' },
    { label: 'Purchase Orders', route: '/purchase-orders', icon: 'receipt_long' }
  ];

  prepareRoute(outlet: RouterOutlet): string {
    return outlet?.activatedRouteData?.['animation'] ?? '';
  }
}
