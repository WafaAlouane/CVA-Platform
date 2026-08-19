import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NbButtonModule, NbCardModule, NbSelectModule, NbSpinnerModule } from '@nebular/theme';
import { NgxEchartsModule } from 'ngx-echarts';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ResilienceService } from '../../@core/services/domain/resilience.service';
import {
  ResilienceNationalIndicatorsDto,
  ResilienceScenarioRequest,
  ResilienceScenarioResult,
  ResilienceSector,
} from '../../@core/models/resilience.model';

const ISO_CODE = 'TUN';

type SliderKey = 'gainScore' | 'readinessScore' | 'waterScore' | 'foodScore' | 'healthScore' | 'ecosystemsScore' | 'habitatScore' | 'infrastructureScore';

// Maps slider (camelCase, matches ResilienceScenarioRequest) to the real
// ND-GAIN column name returned by /latest-real-values (snake_case).
const SLIDERS: { key: SliderKey; ndGainColumn: string; label: string }[] = [
  { key: 'gainScore', ndGainColumn: 'gain_score', label: 'Score global ND-GAIN' },
  { key: 'readinessScore', ndGainColumn: 'readiness_score', label: 'Préparation (readiness)' },
  { key: 'waterScore', ndGainColumn: 'water_score', label: 'Eau' },
  { key: 'foodScore', ndGainColumn: 'food_score', label: 'Alimentation' },
  { key: 'healthScore', ndGainColumn: 'health_score', label: 'Santé' },
  { key: 'ecosystemsScore', ndGainColumn: 'ecosystems_score', label: 'Écosystèmes' },
  { key: 'habitatScore', ndGainColumn: 'habitat_score', label: 'Habitat' },
  { key: 'infrastructureScore', ndGainColumn: 'infrastructure_score', label: 'Infrastructure' },
];

const SECTOR_OPTIONS: { key: ResilienceSector; label: string }[] = [
  { key: 'global', label: 'Score global ND-GAIN' },
  { key: 'water', label: 'Eau' },
  { key: 'food', label: 'Alimentation' },
  { key: 'health', label: 'Santé' },
  { key: 'ecosystems', label: 'Écosystèmes' },
  { key: 'habitat', label: 'Habitat' },
  { key: 'infrastructure', label: 'Infrastructure' },
];

/**
 * Scenario simulator: re-runs the real LSTM (POST /resilience-scenario) with
 * user-adjusted values for the most recent year. The 7 preceding years
 * always stay the country's real history - only the 8th (latest) year is
 * touched, and only for the fields the user actually moved (diffed against
 * the prefill values), so untouched sliders keep ai-service's true
 * historical value rather than resending a value that merely happens to
 * match it.
 */
@Component({
  selector: 'ngx-resilience-scenario',
  standalone: true,
  imports: [CommonModule, FormsModule, NbCardModule, NbButtonModule, NbSelectModule, NbSpinnerModule, NgxEchartsModule],
  templateUrl: './resilience-scenario.component.html',
  styleUrls: ['./resilience-scenario.component.scss'],
})
export class ResilienceScenarioComponent implements OnInit, OnDestroy {
  sliders = SLIDERS;
  sectorOptions = SECTOR_OPTIONS;

  loadingPrefill = true;
  running = false;

  sourceLabel = '';
  sourceYear: number | null = null;

  /** Current slider values, 0-100. */
  values: Record<SliderKey, number> = this.emptyValues();
  /** Values used to prefill the sliders - the diff baseline for overrides. */
  private prefillValues: Record<SliderKey, number> = this.emptyValues();

  selectedSector: ResilienceSector = 'global';
  scenarioResult: ResilienceScenarioResult | null = null;
  hasResult = false;
  errorMessage = '';
  chartOptions: any = {};
  deltaText = '';

  private destroy$ = new Subject<void>();

  readonly objectKeys = Object.keys;

  constructor(private resilienceService: ResilienceService) {}

  ngOnInit(): void {
    this.loadPrefill();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSectorChange(): void {
    this.buildChart();
  }

  runScenario(): void {
    const overrides: ResilienceScenarioRequest = {};
    for (const slider of this.sliders) {
      const current = this.values[slider.key];
      const initial = this.prefillValues[slider.key];
      if (Math.abs(current - initial) > 1e-9) {
        overrides[slider.key] = current / 100;
      }
    }

    this.running = true;
    this.errorMessage = '';
    this.resilienceService.runScenario(ISO_CODE, overrides)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        this.running = false;
        if (!result || result.unavailable || !result.forecast || !result.baseline_forecast) {
          this.hasResult = false;
          this.errorMessage = result?.message || 'Simulation indisponible pour le moment.';
          return;
        }
        this.scenarioResult = result;
        this.hasResult = true;
        this.buildChart();
      });
  }

  private loadPrefill(): void {
    this.resilienceService.getNationalIndicators()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: history => {
          const currentYear = new Date().getFullYear();
          const submitted = history.find(h => h.year === currentYear);
          if (submitted) {
            this.applySubmittedPrefill(submitted);
            this.loadingPrefill = false;
          } else {
            this.loadHistoricalPrefill();
          }
        },
        error: () => this.loadHistoricalPrefill(),
      });
  }

  private loadHistoricalPrefill(): void {
    this.resilienceService.getLatestRealValues(ISO_CODE)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        this.loadingPrefill = false;
        if (!result || result.unavailable || !result.values) {
          this.errorMessage = result?.message || 'Aucune donnée de référence disponible pour préremplir le simulateur.';
          return;
        }
        this.sourceLabel = 'Valeurs de départ : dernières données ND-GAIN réelles';
        this.sourceYear = result.year ?? null;
        for (const slider of this.sliders) {
          const raw = result.values[slider.ndGainColumn];
          const pct = raw !== undefined ? raw * 100 : 0;
          this.values[slider.key] = pct;
          this.prefillValues[slider.key] = pct;
        }
      });
  }

  private applySubmittedPrefill(submitted: ResilienceNationalIndicatorsDto): void {
    this.sourceLabel = 'Valeurs de départ : vos données saisies';
    this.sourceYear = submitted.year;
    const map: Record<SliderKey, number> = {
      gainScore: submitted.gainScore,
      readinessScore: submitted.readinessScore,
      waterScore: submitted.waterScore,
      foodScore: submitted.foodScore,
      healthScore: submitted.healthScore,
      ecosystemsScore: submitted.ecosystemsScore,
      habitatScore: submitted.habitatScore,
      infrastructureScore: submitted.infrastructureScore,
    };
    for (const slider of this.sliders) {
      const pct = (map[slider.key] ?? 0) * 100;
      this.values[slider.key] = pct;
      this.prefillValues[slider.key] = pct;
    }
  }

  private buildChart(): void {
    if (!this.scenarioResult?.forecast || !this.scenarioResult.baseline_forecast) {
      return;
    }
    const scenario = this.scenarioResult.forecast[this.selectedSector];
    const baseline = this.scenarioResult.baseline_forecast[this.selectedSector];
    if (!scenario || !baseline) {
      return;
    }

    const scenarioData = [scenario.t1 * 100, scenario.t2 * 100, scenario.t3 * 100];
    const baselineData = [baseline.t1 * 100, baseline.t2 * 100, baseline.t3 * 100];

    this.chartOptions = {
      color: ['#006699', '#94a3b8'],
      tooltip: { trigger: 'axis' },
      legend: { data: ['Scénario', 'Référence (baseline)'], bottom: 0 },
      grid: { containLabel: true },
      xAxis: { type: 'category', data: ['t+1', 't+2', 't+3'] },
      yAxis: { type: 'value', min: 0, max: 100 },
      series: [
        {
          name: 'Scénario',
          type: 'line',
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          data: scenarioData,
        },
        {
          name: 'Référence (baseline)',
          type: 'line',
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          lineStyle: { type: 'dashed' },
          data: baselineData,
        },
      ],
    };

    const delta = scenarioData[0] - baselineData[0];
    const sign = delta >= 0 ? '+' : '';
    this.deltaText = `${sign}${delta.toFixed(1)} points vs la prévision de référence (t+1)`;
  }

  private emptyValues(): Record<SliderKey, number> {
    return {
      gainScore: 0,
      readinessScore: 0,
      waterScore: 0,
      foodScore: 0,
      healthScore: 0,
      ecosystemsScore: 0,
      habitatScore: 0,
      infrastructureScore: 0,
    };
  }
}
