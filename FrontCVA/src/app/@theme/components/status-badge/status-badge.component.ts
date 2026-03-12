import { Component, Input } from '@angular/core';

/**
 * Reusable status badge component for displaying entity status.
 * Maps common status values to Nebular badge statuses and French labels.
 */
@Component({
  selector: 'ngx-status-badge',
  template: `
    <nb-badge [text]="label" [status]="badgeStatus"></nb-badge>
  `,
  styles: [`
    :host {
      display: inline-block;
    }
  `]
})
export class StatusBadgeComponent {
  @Input() status: string = '';
  @Input() customLabel?: string;
  @Input() customStatus?: string;

  private statusConfig: Record<string, { label: string; badgeStatus: string }> = {
    // Data status
    'DRAFT': { label: 'Brouillon', badgeStatus: 'basic' },
    'SUBMITTED': { label: 'Soumis', badgeStatus: 'info' },
    'UNDER_REVIEW': { label: 'En révision', badgeStatus: 'warning' },
    'VALIDATED': { label: 'Validé', badgeStatus: 'success' },
    'REJECTED': { label: 'Rejeté', badgeStatus: 'danger' },
    'OFFICIAL': { label: 'Officiel', badgeStatus: 'primary' },
    
    // Quality status
    'OK': { label: 'OK', badgeStatus: 'success' },
    'WARNING': { label: 'Attention', badgeStatus: 'warning' },
    'ERROR': { label: 'Erreur', badgeStatus: 'danger' },
    
    // Generic
    'ACTIVE': { label: 'Actif', badgeStatus: 'success' },
    'INACTIVE': { label: 'Inactif', badgeStatus: 'basic' },
    'PENDING': { label: 'En attente', badgeStatus: 'warning' }
  };

  get label(): string {
    if (this.customLabel) return this.customLabel;
    return this.statusConfig[this.status?.toUpperCase()]?.label || this.status;
  }

  get badgeStatus(): string {
    if (this.customStatus) return this.customStatus;
    return this.statusConfig[this.status?.toUpperCase()]?.badgeStatus || 'basic';
  }
}
