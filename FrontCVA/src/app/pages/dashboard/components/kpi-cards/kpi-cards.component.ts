import { Component, Input } from '@angular/core';
import { KpiSummary } from '../../services/insights.service';

@Component({
  selector: 'ngx-kpi-cards',
  templateUrl: './kpi-cards.component.html',
  styleUrls: ['./kpi-cards.component.scss'],
})
export class KpiCardsComponent {
  @Input() summary: KpiSummary | null = null;
  @Input() totalIpccSectorsInReferential = 0;
}
