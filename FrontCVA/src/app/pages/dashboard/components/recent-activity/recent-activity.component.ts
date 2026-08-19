import { Component, Input } from '@angular/core';
import { RecentActivityItem } from '../../services/insights.service';

@Component({
  selector: 'ngx-recent-activity',
  templateUrl: './recent-activity.component.html',
  styleUrls: ['./recent-activity.component.scss'],
})
export class RecentActivityComponent {
  @Input() items: RecentActivityItem[] = [];

  readonly statusIcon: Record<RecentActivityItem['status'], string> = {
    DRAFT: 'edit-2-outline',
    SUBMITTED: 'paper-plane-outline',
    VALIDATED: 'checkmark-circle-2-outline',
    REJECTED: 'close-circle-outline',
  };

  readonly statusColor: Record<RecentActivityItem['status'], string> = {
    DRAFT: 'basic',
    SUBMITTED: 'warning',
    VALIDATED: 'success',
    REJECTED: 'danger',
  };

  readonly statusLabel: Record<RecentActivityItem['status'], string> = {
    DRAFT: 'Brouillon',
    SUBMITTED: 'Soumise',
    VALIDATED: 'Validée',
    REJECTED: 'Rejetée',
  };
}
