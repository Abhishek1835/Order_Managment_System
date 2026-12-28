import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../core/services/toast.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

interface OwnerContact {
  initials: string;
  name: string;
  usn: string;
  role: string;
  email: string;
  area: string;
  tone: string;
}

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PageHeaderComponent],
  template: `
    <app-page-header
      title="Contact Owners & Admins"
      subtitle="Reach the ProcureFlow team for account access, password resets, or procurement support."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Contact & Support' }]">
      <a href="https://github.com/Abhishek1835/Order_Managment_System" target="_blank" rel="noopener" class="btn-secondary-soft">
        <span class="material-icons-round">code</span>
        GitHub Repo
      </a>
    </app-page-header>

    <!-- Owner / Admin 3D Cards -->
    <section class="section-block">
      <div class="section-head">
        <h3>System Owners &amp; Admins</h3>
        <span class="section-badge">ProcureFlow Operations &bull; Admin Desk</span>
      </div>

      <div class="grid-3d">
        <article class="card-3d" *ngFor="let c of contacts" [ngClass]="'tone-' + c.tone">
          <div class="c3d-head">
            <div class="owner-lead">
              <div class="owner-avatar" [ngClass]="c.tone">{{ c.initials }}</div>
              <div>
                <span class="c3d-code">{{ c.usn }}</span>
                <h3 class="c3d-title">{{ c.name }}</h3>
              </div>
            </div>
          </div>

          <div class="c3d-meta">
            <div><span class="m-label">Role</span><span class="m-val">{{ c.role }}</span></div>
            <div><span class="m-label">Focus Area</span><span class="m-val">{{ c.area }}</span></div>
            <div style="grid-column: 1 / -1">
              <span class="m-label">Email</span>
              <span class="m-val">{{ c.email }}</span>
            </div>
          </div>

          <div class="c3d-foot">
            <button type="button" class="c3d-popbtn" (click)="copyEmail(c.email)">
              <span class="material-icons-round">content_copy</span> Copy Email
            </button>
            <a [href]="'mailto:' + c.email + '?subject=ProcureFlow%20Support'" class="icon-btn" title="Open mail app">
              <span class="material-icons-round">mail_outline</span>
            </a>
          </div>
        </article>
      </div>
    </section>

    <!-- Contact Form + Quick Help -->
    <section class="contact-layout">
      <div class="cream-card form-card">
        <h3>Send a Message to Admin</h3>
        <p class="muted-text form-sub">Use this form for account unlocks, role upgrades, or reporting data issues.</p>

        <div class="ticket-banner" *ngIf="lastTicket() as t">
          <span class="material-icons-round">check_circle</span>
          <div>
            <strong>Request Logged Locally ({{ t }})</strong>
            <p>Your message has been captured for demo review. For urgent live support, email any admin above directly.</p>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="form-grid">
            <div>
              <label class="field-lbl" for="ct-name">Your Name *</label>
              <input id="ct-name" type="text" class="input-cream" [class.invalid]="showErr('name')" formControlName="name" placeholder="Full name" />
              <span class="err-msg" *ngIf="showErr('name')">Name is required</span>
            </div>

            <div>
              <label class="field-lbl" for="ct-email">Work Email *</label>
              <input id="ct-email" type="email" class="input-cream" [class.invalid]="showErr('email')" formControlName="email" placeholder="you@company.com" />
              <span class="err-msg" *ngIf="showErr('email')">Enter a valid email</span>
            </div>

            <div>
              <label class="field-lbl" for="ct-cat">Category *</label>
              <select id="ct-cat" class="select-cream" formControlName="category">
                <option value="Account / Password Reset">Account / Password Reset</option>
                <option value="Role & Access Request">Role &amp; Access Request</option>
                <option value="PO / Quotation Issue">PO / Quotation Issue</option>
                <option value="Supplier / Product Data">Supplier / Product Data</option>
                <option value="Bug Report / Feedback">Bug Report / Feedback</option>
              </select>
            </div>

            <div>
              <label class="field-lbl" for="ct-pri">Priority *</label>
              <select id="ct-pri" class="select-cream" formControlName="priority">
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div class="form-grid-full">
              <label class="field-lbl" for="ct-msg">Message *</label>
              <textarea id="ct-msg" class="textarea-cream" [class.invalid]="showErr('message')" formControlName="message" placeholder="Describe how the admin team can help..."></textarea>
              <span class="err-msg" *ngIf="showErr('message')">Please enter at least 10 characters</span>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-secondary-soft" (click)="resetForm()">Reset</button>
            <button type="submit" class="btn-primary-soft" [disabled]="form.invalid">
              <span class="material-icons-round">send</span>
              Submit Request
            </button>
          </div>
        </form>
      </div>

      <aside class="cream-card help-card">
        <h3>Quick Help &amp; Resources</h3>
        <div class="faq-list">
          <div class="faq-item">
            <strong><span class="material-icons-round">lock_clock</span> Account locked?</strong>
            <p>After 5 failed login attempts, accounts automatically lock for <strong>15 minutes</strong> (HTTP 423). Wait or ask an Admin to reset your password.</p>
          </div>
          <div class="faq-item">
            <strong><span class="material-icons-round">admin_panel_settings</span> Need higher access?</strong>
            <p>Roles are enforced on the server (<code>REQUESTER</code>, <code>EXECUTIVE</code>, <code>MANAGER</code>, <code>DATA_ADMIN</code>, <code>ADMIN</code>). Contact the Primary Admin to request a change.</p>
          </div>
          <div class="faq-item">
            <strong><span class="material-icons-round">schedule</span> Support Hours</strong>
            <p>Mon &ndash; Sat, 9:00 AM &ndash; 6:00 PM IST &bull; Internal Operations Support Desk</p>
          </div>
        </div>

        <div class="resource-links">
          <a href="http://localhost:8080/swagger-ui.html" target="_blank" rel="noopener" class="res-link">
            <span class="material-icons-round">api</span>
            <span>Swagger API Docs</span>
          </a>
          <a routerLink="/dashboard" class="res-link">
            <span class="material-icons-round">space_dashboard</span>
            <span>Back to Dashboard</span>
          </a>
        </div>
      </aside>
    </section>
  `,
  styles: [`
    .section-block { margin-bottom: var(--space-5); }
    .section-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
    .section-head h3 { font-family: var(--font-display); font-size: 20px; margin: 0; }
    .section-badge {
      font-size: 12px; font-weight: 600; padding: 4px 12px; border-radius: var(--radius-pill);
      background: var(--primary-soft); border: 1px solid var(--primary); color: var(--primary);
    }

    .owner-lead { display: flex; align-items: center; gap: 12px; }
    .owner-avatar {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-family: var(--font-display); font-size: 16px; font-weight: 700;
      background: var(--primary-soft); color: var(--primary); border: 1px solid var(--primary);
      flex-shrink: 0;
    }
    .owner-avatar.sage { background: var(--accent-sage-soft); color: var(--accent-sage-text); border-color: var(--accent-sage); }
    .owner-avatar.clay { background: var(--accent-clay-soft); color: var(--accent-clay-text); border-color: var(--accent-clay); }
    .owner-avatar.mist { background: var(--accent-mist-soft); color: var(--accent-mist-text); border-color: var(--accent-mist); }

    .icon-btn {
      display: inline-flex; align-items: center; justify-content: center;
      width: 32px; height: 32px; border-radius: 8px;
      color: var(--text-muted); transition: background 160ms ease, color 160ms ease;
    }
    .icon-btn:hover { background: var(--surface-hover); color: var(--primary); }
    .icon-btn .material-icons-round { font-size: 18px; }

    .contact-layout { display: grid; grid-template-columns: 1.45fr 1fr; gap: var(--space-4); align-items: start; }
    @media (max-width: 960px) { .contact-layout { grid-template-columns: 1fr; } }

    .form-card h3, .help-card h3 { font-family: var(--font-display); font-size: 20px; margin: 0 0 6px; }
    .form-sub { font-size: var(--text-xs); margin: 0 0 18px; }
    .field-lbl { display: block; font-size: 12.5px; font-weight: 600; color: var(--text); margin-bottom: 6px; }
    .err-msg { display: block; font-size: 12px; color: var(--accent-blush-text); margin-top: 4px; }

    .ticket-banner {
      display: flex; align-items: flex-start; gap: 10px;
      padding: 12px 14px; margin-bottom: 16px; border-radius: var(--radius-input);
      background: var(--accent-sage-soft); border: 1px solid var(--accent-sage); color: var(--text);
    }
    .ticket-banner .material-icons-round { color: var(--accent-sage-text); margin-top: 2px; }
    .ticket-banner p { margin: 2px 0 0; font-size: 12.5px; color: var(--text-muted); }

    .faq-list { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; }
    .faq-item {
      padding: 12px 14px; border-radius: var(--radius-input);
      background: var(--surface-alt); border: 1px solid var(--border);
    }
    .faq-item strong { display: flex; align-items: center; gap: 7px; font-size: 13.5px; color: var(--text); margin-bottom: 4px; }
    .faq-item strong .material-icons-round { font-size: 17px; color: var(--primary); }
    .faq-item p { margin: 0; font-size: 12.5px; color: var(--text-muted); line-height: 1.48; }
    .faq-item code { color: var(--text); background: var(--surface); padding: 1px 5px; border-radius: 4px; border: 1px solid var(--border); }

    .resource-links { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
    .res-link {
      display: flex; align-items: center; gap: 8px; padding: 10px 12px;
      border-radius: var(--radius-input); border: 1px solid var(--border-strong);
      background: var(--btn-secondary-bg); color: var(--text); font-size: 13px; font-weight: 600;
      transition: border-color 160ms ease, background 160ms ease;
    }
    .res-link:hover { border-color: var(--primary); background: var(--primary-soft); color: var(--text); }
    .res-link .material-icons-round { font-size: 18px; color: var(--primary); }
  `]
})
export class ContactComponent {
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly lastTicket = signal<string | null>(null);

  readonly contacts: OwnerContact[] = [
    {
      initials: 'AC',
      name: 'Abhishek Kumar Choudhary',
      usn: 'ADMIN-01',
      role: 'Project Owner & Admin',
      email: 'abhishek@procureflow.local',
      area: 'Architecture & Security',
      tone: 'sand'
    },
    {
      initials: 'AS',
      name: 'Abhyudaya Shukla',
      usn: 'ADMIN-02',
      role: 'Backend & DB Admin',
      email: 'abhyudaya@procureflow.local',
      area: 'Platform & Database',
      tone: 'sage'
    },
    {
      initials: 'AD',
      name: 'Adarsh Singh',
      usn: 'ADMIN-03',
      role: 'Frontend & UX Lead',
      email: 'adarsh@procureflow.local',
      area: 'Interface & Maps',
      tone: 'clay'
    },
    {
      initials: 'AR',
      name: 'Ayush Raj',
      usn: 'ADMIN-04',
      role: 'QA & Operations Admin',
      email: 'ayush@procureflow.local',
      area: 'Quality & Workflows',
      tone: 'mist'
    }
  ];

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    category: ['Account / Password Reset', [Validators.required]],
    priority: ['Normal', [Validators.required]],
    message: ['', [Validators.required, Validators.minLength(10)]]
  });

  showErr(field: string): boolean {
    const c = this.form.get(field);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  copyEmail(email: string): void {
    navigator.clipboard?.writeText(email).catch(() => {});
    this.toast.success(`Copied ${email}`, 'Email copied');
  }

  resetForm(): void {
    this.form.reset({
      name: '',
      email: '',
      category: 'Account / Password Reset',
      priority: 'Normal',
      message: ''
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const id = 'SUP-' + Math.floor(1000 + Math.random() * 9000);
    this.lastTicket.set(id);
    this.toast.success(`Support request ${id} recorded for the admin team.`, 'Message sent');
    this.resetForm();
  }
}
