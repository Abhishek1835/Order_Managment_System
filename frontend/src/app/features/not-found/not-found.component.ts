import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="nf-wrap cream-card animate-enter">
      <div class="nf-code number-font">404</div>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or may have been moved.</p>
      <a routerLink="/dashboard" class="btn-primary-soft">Back to Dashboard</a>
    </div>
  `,
  styles: [`
    .nf-wrap {
      max-width: 480px;
      margin: var(--space-8) auto;
      text-align: center;
      padding: var(--space-7) var(--space-5);
    }
    .nf-code {
      font-size: 56px;
      font-weight: 700;
      color: var(--primary);
      line-height: 1;
      margin-bottom: var(--space-3);
    }
    h1 {
      font-size: var(--text-xl);
      margin-bottom: var(--space-2);
    }
    p {
      color: var(--text-muted);
      margin: 0 0 var(--space-5);
    }
  `]
})
export class NotFoundComponent {}
