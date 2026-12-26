import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthUser, UserRole } from '../../core/models/auth.models';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, PageHeaderComponent, FormFieldComponent, StatusBadgeComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header
      title="Users & Roles"
      subtitle="Admin-only management of user accounts, role assignments, and password resets."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Users' }]">
      <button type="button" class="btn-primary-soft" (click)="openCreate()">
        <span class="material-icons-round">person_add</span>
        Add User
      </button>
    </app-page-header>

    <form class="cream-card editor-card animate-enter" *ngIf="showForm()" [formGroup]="form" (ngSubmit)="save()">
      <h2 style="margin-bottom: 16px;">{{ editingId() ? 'Edit User' : 'Create User' }}</h2>
      <div class="form-grid">
        <app-form-field label="Full Name" [required]="true">
          <input type="text" class="input-cream" formControlName="fullName" />
        </app-form-field>
        <app-form-field label="Email" [required]="true">
          <input type="email" class="input-cream" formControlName="email" />
        </app-form-field>
        <app-form-field label="Role" [required]="true">
          <select class="select-cream" formControlName="role">
            <option *ngFor="let r of roles" [value]="r">{{ r }}</option>
          </select>
        </app-form-field>
        <app-form-field label="Department" [required]="true">
          <input type="text" class="input-cream" formControlName="department" />
        </app-form-field>
        <app-form-field label="Temporary Password" [required]="true" hint="Min 8 characters" *ngIf="!editingId()">
          <input type="password" class="input-cream" formControlName="password" />
        </app-form-field>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-secondary-soft" (click)="showForm.set(false)">Cancel</button>
        <button type="submit" class="btn-primary-soft" [disabled]="form.invalid">
          {{ editingId() ? 'Save Changes' : 'Create User' }}
        </button>
      </div>
    </form>

    <div class="cream-card">
      <div class="toolbar">
        <input type="text" class="input-cream search-inp" placeholder="Search name, email, or department..."
               [(ngModel)]="search" (ngModelChange)="load()" />
        <select class="select-cream filter-sel" [(ngModel)]="roleFilter" (ngModelChange)="load()">
          <option value="">All Roles</option>
          <option *ngFor="let r of roles" [value]="r">{{ r }}</option>
        </select>
      </div>

      <app-skeleton-loader *ngIf="loading" [rows]="5"></app-skeleton-loader>

      <div class="table-scroll" *ngIf="!loading">
        <table class="cream-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th style="text-align:right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let u of users" class="stagger-row">
              <td><strong>{{ u.fullName }}</strong></td>
              <td class="muted-text">{{ u.email }}</td>
              <td><app-status-badge status="ISSUED" [customLabel]="u.role"></app-status-badge></td>
              <td>{{ u.department }}</td>
              <td>
                <app-status-badge [status]="u.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
                <span class="lock-chip" *ngIf="u.lockedUntil">Locked</span>
              </td>
              <td class="actions">
                <button type="button" class="btn-secondary-soft mini-btn" (click)="openEdit(u)">Edit</button>
                <button type="button" class="btn-secondary-soft mini-btn" (click)="promptReset(u)">Reset PW</button>
                <button type="button"
                        [ngClass]="u.active ? 'btn-danger-soft' : 'btn-sage-soft'"
                        class="mini-btn"
                        (click)="toggleActive(u)">
                  {{ u.active ? 'Deactivate' : 'Activate' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .editor-card { margin-bottom: var(--space-5); }
    .toolbar { display: flex; gap: 12px; margin-bottom: var(--space-4); flex-wrap: wrap; }
    .search-inp { max-width: 340px; }
    .filter-sel { width: auto; min-width: 160px; }
    .table-scroll { overflow-x: auto; }
    .cream-table { width: 100%; border-collapse: collapse; font-size: var(--text-sm); }
    .cream-table th { text-align: left; padding: 12px; font-size: var(--text-xs); text-transform: uppercase; color: var(--text-muted); background: var(--surface-alt); border-bottom: 1px solid var(--border); }
    .cream-table td { padding: 12px; border-bottom: 1px solid var(--border); }
    .actions { text-align: right; white-space: nowrap; display: flex; gap: 6px; justify-content: flex-end; }
    .mini-btn { padding: 5px 10px; font-size: 12px; }
    .lock-chip { margin-left: 6px; font-size: 11px; padding: 2px 7px; border-radius: 999px; background: var(--accent-clay-soft); color: var(--accent-clay-text); font-weight: 600; }
  `]
})
export class UserListComponent implements OnInit {
  private readonly service = inject(UserService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly roles: UserRole[] = ['ADMIN', 'MANAGER', 'EXECUTIVE', 'DATA_ADMIN', 'REQUESTER'];
  readonly showForm = signal(false);
  readonly editingId = signal<number | null>(null);

  users: AuthUser[] = [];
  loading = true;
  search = '';
  roleFilter = '';

  form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    role: ['REQUESTER' as UserRole, [Validators.required]],
    department: ['', [Validators.required]],
    password: ['']
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.service.list(this.search, this.roleFilter).subscribe({
      next: (res) => { this.users = res.content; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({ fullName: '', email: '', role: 'REQUESTER', department: '', password: '' });
    this.form.get('password')?.setValidators([Validators.required, Validators.minLength(8)]);
    this.form.get('password')?.updateValueAndValidity();
    this.showForm.set(true);
  }

  openEdit(u: AuthUser): void {
    this.editingId.set(u.id);
    this.form.reset({ fullName: u.fullName, email: u.email, role: u.role, department: u.department, password: '' });
    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();
    this.showForm.set(true);
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const id = this.editingId();
    const req$ = id
      ? this.service.update(id, { fullName: v.fullName, email: v.email, role: v.role, department: v.department, active: true })
      : this.service.create({ fullName: v.fullName, email: v.email, role: v.role, department: v.department, password: v.password, active: true });

    req$.subscribe({
      next: () => {
        this.showForm.set(false);
        this.toast.success(id ? 'User updated.' : 'User created.');
        this.load();
      }
    });
  }

  toggleActive(u: AuthUser): void {
    const req$ = u.active ? this.service.deactivate(u.id) : this.service.activate(u.id);
    req$.subscribe({
      next: () => {
        this.toast.success(`${u.fullName} ${u.active ? 'deactivated' : 'activated'}.`);
        this.load();
      }
    });
  }

  promptReset(u: AuthUser): void {
    const np = window.prompt(`Enter a new temporary password for ${u.fullName} (min 8 characters):`);
    if (!np || np.length < 8) return;
    this.service.resetPassword(u.id, np).subscribe({
      next: () => {
        this.toast.success(`Password reset and account unlocked for ${u.fullName}.`);
        this.load();
      }
    });
  }
}
