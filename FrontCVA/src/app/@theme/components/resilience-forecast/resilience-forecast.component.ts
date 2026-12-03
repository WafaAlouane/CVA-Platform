import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NbBadgeModule, NbCardModule, NbSelectModule, NbSpinnerModule, NbTooltipModule } from '@nebular/theme';
import { NgxEchartsModule } from 'ngx-echarts';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ResilienceService } from '../../../@core/services/domain/resilience.service';
import { ResilienceForecastResult, ResilienceSector } from '../../../@core/models/resilience.model';

type BadgeStatus = 'danger' | 'success' | 'basic';
type BadgeState = 'high' | 'medium' | 'low' | 'unavailable';

const UNAVAILABLE_MESSAGE = 'Prevision de resilience indisponible';

const SECTOR_OPTIONS: { key: ResilienceSector; label: string }[] = [
  { key: 'global', label: 'Score global ND-GAIN' },
  { key: 'water', label: 'Eau' },
  { key: 'food', label: 'Alimentation' },
  { key: 'health', label: 'Sante' },
  { key: 'ecosystems', label: 'Ecosystemes' },
  { key: 'habitat', label: 'Habitat' },
  { key: 'infrastructure', label: 'Infrastructures' },
];

/**
 * Displays the ai-service resilience LSTM forecast (t+1/t+2/t+3) for a given
 * country, as a non-blocking dashboard widget. Mirrors cva-coherence-badge's
 * confidence styling (same 3 Nebular statuses + the same CSS gray-override
 * trick), but maps 4 logical states (HIGH/MEDIUM/LOW/unavailable) onto them
 * since resilience confidence has 3 tiers instead of coherence's single LOW
 * distinction: HIGH -> success, MEDIUM -> basic (unmodified), LOW and
 * unavailable both -> basic forced to gray, exactly like coherence's
 * low-confidence/unavailable pairing.
 */
@Component({
  selector: 'cva-resilience-forecast',
  standalone: true,
  imports: [CommonModule, FormsModule, NbCardModule, NbBadgeModule, NbTooltipModule, NbSpinnerModule, NbSelectModule, NgxEchartsModule],
  template: `
    <nb-card>
      <nb-card-header>
        Resilience climatique (ND-GAIN, prevision 3 ans)
        <nb-badge
          *ngIf="!loading"
          class="resilience-badge"
          [ngClass]="'state-' + state"
          [text]="label"
          [status]="badgeStatus"
          [nbTooltip]="tooltipMessage"
        ></nb-badge>
      </nb-card-header>
      <nb-card-body>
        <nb-spinner *ngIf="loading" status="primary" size="medium"></nb-spinner>

        <div *ngIf="!loading && state === 'unavailable'" class="unavailable-message">
          {{ tooltipMessage }}
        </div>

        <ng-container *ngIf="!loading && state !== 'unavailable'">
          <nb-select [(selected)]="selectedSector" (selectedChange)="onSectorChange()" size="small">
            <nb-option *ngFor="let sector of sectorOptions" [value]="sector.key">{{ sector.label }}</nb-option>
          </nb-select>
          <div echarts [options]="chartOptions" class="resilience-chart"></div>
        </ng-container>
      </nb-card-body>
    </nb-card>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
    :host ::ng-deep nb-card {
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    nb-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    nb-select {
      margin-bottom: 0.75rem;
    }
    .resilience-chart {
      height: 380px;
    }
    .unavailable-message {
      color: #8f9bb3;
      font-style: italic;
      padding: 1rem 0;
    }
    :host ::ng-deep nb-badge.resilience-badge {
      position: static !important;
      display: inline-block;
    }
    /* LOW confidence and unavailable both use a neutral gray, distinct from
       Nebular's "basic" status used for MEDIUM - same override as
       cva-coherence-badge's state-low-confidence/state-unavailable. */
    :host ::ng-deep nb-badge.resilience-badge.state-low,
    :host ::ng-deep nb-badge.resilience-badge.state-unavailable {
      background-color: #8f9bb3 !important;
      color: #ffffff !important;
    }
  `]
})
export class ResilienceForecastComponent implements OnInit, OnDestroy {
  @Input() isoCode!: string;

  loading = true;
  badgeStatus: BadgeStatus = 'basic';
  state: BadgeState = 'unavailable';
  label = '…';
  tooltipMessage = '';
  result: ResilienceForecastResult | null = null;

  sectorOptions = SECTOR_OPTIONS;
  selectedSector: ResilienceSector = 'global';
  chartOptions: any = {};

  private destroy$ = new Subject<void>();

  constructor(private resilienceService: ResilienceService) {}

  ngOnInit(): void {
    if (!this.isoCode) {
      this.loading = false;
      this.applyResult(null);
      return;
    }

    this.resilienceService.getResilienceForecast(this.isoCode)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        this.result = result;
        this.applyResult(result);
        this.loading = false;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSectorChange(): void {
    this.buildChart();
  }

  private applyResult(result: ResilienceForecastResult | null): void {
    if (!result || result.unavailable || !result.forecast) {
      this.state = 'unavailable';
      this.badgeStatus = 'basic';
      this.label = 'Indisponible';
      this.tooltipMessage = result?.message || UNAVAILABLE_MESSAGE;
      return;
    }

    this.tooltipMessage = `${result.years_available} annees de donnees disponibles`;

    switch (result.confidence) {
      case 'HIGH':
        this.state = 'high';
        this.badgeStatus = 'success';
        this.label = 'Confiance elevee';
        break;
      case 'MEDIUM':
        this.state = 'medium';
        this.badgeStatus = 'basic';
        this.label = 'Confiance moyenne';
        break;
      default:
        this.state = 'low';
        this.badgeStatus = 'basic';
        this.label = 'Confiance faible';
        break;
    }

    this.buildChart();
  }

  private buildChart(): void {
    if (!this.result?.forecast) {
      return;
    }
    const sectorForecast = this.result.forecast[this.selectedSector];
    if (!sectorForecast) {
      return;
    }

    this.chartOptions = {
      color: ['#006699'],
      tooltip: { trigger: 'axis' },
      grid: { containLabel: true },
      xAxis: {
        type: 'category',
        data: ['t+1', 't+2', 't+3'],
      },
      yAxis: {
        type: 'value',
      },
      series: [
        {
          name: this.sectorOptions.find(s => s.key === this.selectedSector)?.label,
          type: 'line',
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          data: [sectorForecast.t1, sectorForecast.t2, sectorForecast.t3],
        },
      ],
    };
  }
}
