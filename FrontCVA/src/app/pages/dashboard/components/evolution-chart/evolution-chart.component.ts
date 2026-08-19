import { Component, Input, OnChanges } from '@angular/core';
import { YearlyEvolutionPoint } from '../../services/insights.service';

@Component({
  selector: 'ngx-evolution-chart',
  templateUrl: './evolution-chart.component.html',
  styleUrls: ['./evolution-chart.component.scss'],
})
export class EvolutionChartComponent implements OnChanges {
  @Input() data: YearlyEvolutionPoint[] = [];
  options: any = {};

  ngOnChanges(): void {
    this.options = {
      color: ['#006699', '#00b39f'],
      tooltip: { trigger: 'axis' },
      legend: { data: ['Déclarations par année', 'Taux de validation (%)'], bottom: 0 },
      grid: { containLabel: true },
      xAxis: {
        type: 'category',
        data: this.data.map(d => String(d.year)),
      },
      yAxis: [
        { type: 'value', name: 'Déclarations' },
        { type: 'value', name: 'Taux de validation (%)', min: 0, max: 100 },
      ],
      series: [
        {
          name: 'Déclarations par année',
          type: 'line',
          yAxisIndex: 0,
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          data: this.data.map(d => d.declarationCount),
        },
        {
          name: 'Taux de validation (%)',
          type: 'line',
          yAxisIndex: 1,
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          lineStyle: { type: 'dashed' },
          data: this.data.map(d => Math.round(d.validationRate * 10) / 10),
        },
      ],
    };
  }
}
