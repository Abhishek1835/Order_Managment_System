import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PageHeaderComponent, FormFieldComponent, StatusBadgeComponent],
  template: `
    <app-page-header
      title="My Profile"
      subtitle="View your account details and update your password."
      [breadcrumbs]="[{ label: 'Dashboard', link: '/dashboard' }, { label: 'Profile' }]">
    </app-page-header>

    <div class="profile-grid animate-enter" *ngIf="auth.currentUser() as u">
      <div class="cream-card">
        <div class="p-head">
          <div class="avatar">{{ u.fullName.charAt(0).toUpperCase() }}</div>
          <div>
            <h2>{{ u.fullName }}</h2>
            <span class="muted-text">{{ u.email }}</span>
          </div>
        </div>
        <dl class="info-list">
          <div><dt>Role</dt><dd><app-status-badge status="APPROVED" [customLabel]="u.role"></app-status-badge></dd></div>
          <div><dt>Department</dt><dd>{{ u.department }}</dd></div>
          <div><dt>Account Status</dt><dd><app-status-badge [status]="u.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></dd></div>
          <div><dt>Last Login</dt><dd>{{ u.lastLogin ? (u.lastLogin | date:'medium') : 'First session' }}</dd></div>
        </dl>
      </div>

      <form class="cream-card" [formGroup]="form" (ngSubmit)="submit()">
        <h2 style="margin-bottom: 16px;">Change Password</h2>
        <div class="pw-fields">
          <app-form-field label="Current Password" [required]="true">
            <input type="password" class="input-cream" formControlName="currentPassword" />
          </app-form-field>
          <app-form-field label="New Password" [required]="true" hint="Minimum 8 characters">
            <input type="password" class="input-cream" formControlName="newPassword" />
          </app-form-field>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn-primary-soft" [disabled]="form.invalid || saving()">
            {{ saving() ? 'Updating...' : 'Update Password' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-5); }
    @media (max-width: 900px) { .profile-grid { grid-template-columns: 1fr; } }
    .p-head { display: flex; align-items: center; gap: 14px; margin-bottom: var(--space-5); }
    .avatar {
      width: 52px; height: 52px; border-radius: 16px;
      background: var(--primary); color: var(--text-inverse);
      display: flex; align-items: center; justify-content: center;
      font-family: var(--font-display); font-size: 24px; font-weight: 700;
    }
    .info-list { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); margin: 0; }
    .info-list dt { font-size: var(--text-xs); color: var(--text-muted); text-transform: uppercase; margin-bottom: 4px; }
    .info-list dd { margin: 0; }
    .pw-fields { display: flex; flex-direction: column; gap: var(--space-4); }
  `]
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly saving = signal(false);

  form = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });

  submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.toast.success('Your password has been updated.');
      },
      error: () => {
        this.saving.set(false);
      }
    });
  }
}
