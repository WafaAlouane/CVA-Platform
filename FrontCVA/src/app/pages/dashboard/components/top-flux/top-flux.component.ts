import { Component, Input } from '@angular/core';
import { TopFluxPoint } from '../../services/insights.service';

@Component({
  selector: 'ngx-top-flux',
  templateUrl: './top-flux.component.html',
  styleUrls: ['./top-flux.component.scss'],
})
export class TopFluxComponent {
  @Input() items: TopFluxPoint[] = [];
}
