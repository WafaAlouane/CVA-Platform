import { Component, Input, Output, EventEmitter } from '@angular/core';

/**
 * Reusable empty state component for displaying when no data is available.
 */
@Component({
  selector: 'ngx-empty-state',
  template: `
    <div class="empty-state text-center p-4">
      <nb-icon [icon]="icon" class="empty-icon mb-3"></nb-icon>
      <h5>{{ title }}</h5>
      <p class="text-muted mb-3">{{ message }}</p>
      <button *ngIf="actionLabel" nbButton [status]="actionStatus" (click)="onAction()">
        <nb-icon *ngIf="actionIcon" [icon]="actionIcon"></nb-icon>
        {{ actionLabel }}
      </button>
    </div>
  `,
  styles: [`
    .empty-state {
      padding: 2rem;
    }
    .empty-icon {
      font-size: 3rem;
      color: #8f9bb3;
    }
  `]
})
export class EmptyStateComponent {
  @Input() icon: string = 'inbox-outline';
  @Input() title: string = 'Aucune donnée';
  @Input() message: string = 'Aucun élément à afficher.';
  @Input() actionLabel?: string;
  @Input() actionIcon?: string;
  @Input() actionStatus: string = 'primary';

  @Output() action = new EventEmitter<void>();

  onAction(): void {
    this.action.emit();
  }
}
