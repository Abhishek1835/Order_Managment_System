import { animate, query, style, transition, trigger } from '@angular/animations';

export const routeFadeSlide = trigger('routeFadeSlide', [
  transition('* <=> *', [
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(8px)' })
    ], { optional: true }),
    query(':enter', [
      animate('250ms cubic-bezier(0.22, 1, 0.36, 1)', style({ opacity: 1, transform: 'translateY(0)' }))
    ], { optional: true })
  ])
]);
