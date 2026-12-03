import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { BenchmarkData, InsightsService } from '../../services/insights.service';

@Component({
  selector: 'ngx-sector-benchmark',
  templateUrl: './sector-benchmark.component.html',
  styleUrls: ['./sector-benchmark.component.scss'],
})
export class SectorBenchmarkComponent implements OnInit {
  userSeriesLabel = 'Vos déclarations (comptage, échelle interne)';
  benchmark: BenchmarkData | null = null;

  userOptions: any = {};
  referenceOptions: any = {};

  constructor(private insightsService: InsightsService) {}

  ngOnInit(): void {
    forkJoin({
      userBreakdown: this.insightsService.getSectorBreakdown(),
      benchmark: this.insightsService.getSectorBenchmark(),
    }).subscribe(({ userBreakdown, benchmark }) => {
      this.benchmark = benchmark;
      this.userOptions = this.buildChart(
        userBreakdown,
        d => d.ipccSectorName,
        d => d.declarationCount,
        '#006699',
        'Déclarations'
      );
      this.referenceOptions = this.buildChart(
        benchmark.sectors,
        d => d.ipccSectorName,
        d => d.referenceEmissionSharePercent,
        '#7a7a7a',
        '% des émissions mondiales'
      );
    });
  }

  private buildChart<T>(
    items: T[],
    labelFn: (item: T) => string,
    valueFn: (item: T) => number,
    color: string,
    axisName: string
  ): any {
    return {
      color: [color],
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: items.map(labelFn) },
      yAxis: { type: 'value', name: axisName },
      series: [
        {
          type: 'bar',
          data: items.map(valueFn),
        },
      ],
    };
  }
}
