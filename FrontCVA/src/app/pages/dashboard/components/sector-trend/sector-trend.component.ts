import { Component, Input, OnChanges } from '@angular/core';
import { SectorYearBreakdownPoint } from '../../services/insights.service';

const PALETTE = ['#006699', '#2f9bd6', '#66c2ff', '#00b39f', '#8f9bb3'];

@Component({
  selector: 'ngx-sector-trend',
  templateUrl: './sector-trend.component.html',
  styleUrls: ['./sector-trend.component.scss'],
})
export class SectorTrendComponent implements OnChanges {
  @Input() data: SectorYearBreakdownPoint[] = [];
  options: any = {};
  hasData = false;

  ngOnChanges(): void {
    this.hasData = this.data.length > 0;
    if (!this.hasData) {
      this.options = {};
      return;
    }

    const years = [...new Set(this.data.map(d => d.year))].sort((a, b) => a - b);
    const sectorNames = [...new Set(this.data.map(d => d.ipccSectorName))].sort();

    const series = sectorNames.map((sectorName, i) => ({
      name: sectorName,
      type: 'bar',
      stack: 'total',
      emphasis: { focus: 'series' },
      itemStyle: { color: PALETTE[i % PALETTE.length] },
      data: years.map(year => {
        const point = this.data.find(d => d.year === year && d.ipccSectorName === sectorName);
        return point ? point.declarationCount : 0;
      }),
    }));

    this.options = {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { bottom: 0, type: 'scroll' },
      grid: { containLabel: true },
      xAxis: { type: 'category', data: years.map(String) },
      yAxis: { type: 'value', name: 'Déclarations' },
      series,
    };
  }
}
