import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgxEchartsModule } from 'ngx-echarts';
import {
  NbCardModule,
  NbIconModule,
  NbSpinnerModule,
  NbButtonModule,
  NbAlertModule,
  NbTooltipModule,
} from '@nebular/theme';

import { DashboardComponent } from './dashboard.component';
import { KpiCardsComponent } from './components/kpi-cards/kpi-cards.component';
import { EvolutionChartComponent } from './components/evolution-chart/evolution-chart.component';
import { SectorTrendComponent } from './components/sector-trend/sector-trend.component';
import { SectorBenchmarkComponent } from './components/sector-benchmark/sector-benchmark.component';
import { TopFluxComponent } from './components/top-flux/top-flux.component';
import { NewsCarboneComponent } from './components/news-carbone/news-carbone.component';
import { ResilienceForecastComponent } from '../../@theme/components/resilience-forecast/resilience-forecast.component';
import { SigMapComponent } from '../sig/sig-map.component';
import { PipesModule } from '../../@core/pipes/pipes.module';

@NgModule({
  declarations: [
    DashboardComponent,
    KpiCardsComponent,
    EvolutionChartComponent,
    SectorTrendComponent,
    SectorBenchmarkComponent,
    TopFluxComponent,
    NewsCarboneComponent,
  ],
  imports: [
    CommonModule,
    RouterModule,
    NgxEchartsModule,
    NbCardModule,
    NbIconModule,
    NbSpinnerModule,
    NbButtonModule,
    NbAlertModule,
    NbTooltipModule,
    ResilienceForecastComponent,
    SigMapComponent,
    PipesModule,
  ],
})
export class DashboardModule {}
