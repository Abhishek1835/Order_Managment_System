import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="f-wrap cream-card animate-enter">
      <div class="f-code number-font">403</div>
      <h1>Access restricted</h1>
      <p>Your current role does not have permission to open this page.</p>
      <a routerLink="/dashboard" class="btn-primary-soft">Back to Dashboard</a>
    </div>
  `,
  styles: [`
    .f-wrap {
      max-width: 460px;
      margin: var(--space-8) auto;
      text-align: center;
      padding: var(--space-7) var(--space-5);
    }
    .f-code {
      font-size: 56px;
      font-weight: 700;
      color: var(--accent-clay);
      line-height: 1;
      margin-bottom: var(--space-3);
    }
    h1 { font-size: var(--text-xl); margin-bottom: var(--space-2); }
    p { color: var(--text-muted); margin: 0 0 var(--space-5); }
  `]
})
export class ForbiddenComponent {}
