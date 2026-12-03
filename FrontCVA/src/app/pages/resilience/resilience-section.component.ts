import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NbBadgeModule, NbButtonModule, NbCardModule, NbDialogService, NbIconModule, NbSpinnerModule, NbTooltipModule } from '@nebular/theme';
import { NgxEchartsModule } from 'ngx-echarts';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../@core/services/technical/auth.service';
import { UserRole } from '../../@core/models/user.model';
import { ResilienceService } from '../../@core/services/domain/resilience.service';
import {
  ResilienceConfidence,
  ResilienceForecastResult,
  ResilienceRegionalComparisonResult,
  ResilienceSector,
} from '../../@core/models/resilience.model';
import {
  computePriorityLevel,
  computePriorityScore,
  computeSectorStatus,
  generateSectorInsight,
  PriorityLevel,
  SectorStatus,
} from './resilience-status.util';
import { ResilienceConfidenceDialogComponent } from './resilience-confidence-dialog.component';
import { RESILIENCE_SECTOR_CONTENT } from './resilience-sector-content';
import { ResilienceScenarioComponent } from './resilience-scenario.component';

// Country this dedicated page focuses on. The rest of the platform (dashboard
// widget, backend, ai-service) is already single-country (TUN) at this stage.
const ISO_CODE = 'TUN';

const UNAVAILABLE_MESSAGE = 'Données insuffisantes pour ce pays';

type ConfidenceBadgeStatus = 'success' | 'basic';
type ConfidenceState = 'high' | 'medium' | 'low' | 'unavailable';

const SECTOR_META: { key: ResilienceSector; label: string; icon: string }[] = [
  { key: 'water', label: 'Eau', icon: 'droplet-outline' },
  { key: 'food', label: 'Alimentation', icon: 'shopping-bag-outline' },
  { key: 'health', label: 'Santé', icon: 'heart-outline' },
  { key: 'ecosystems', label: 'Écosystèmes', icon: 'globe-2-outline' },
  { key: 'habitat', label: 'Habitat', icon: 'home-outline' },
  { key: 'infrastructure', label: 'Infrastructure', icon: 'hard-drive-outline' },
];

// Comparison chart categories: global score + the 6 sectors, in this order.
const COMPARISON_CATEGORIES: { key: ResilienceSector; label: string }[] = [
  { key: 'global', label: 'Score global' },
  ...SECTOR_META.map(s => ({ key: s.key, label: s.label })),
];

interface SectorCardVm {
  key: ResilienceSector;
  label: string;
  icon: string;
  scoreT1: number;
  scoreT3: number;
  status: SectorStatus;
  message: string;
  description: string;
  indicatorExamples: string[];
  recommendations: string[];
  riskImplication: string;
  expanded: boolean;
}

interface PriorityItemVm extends SectorCardVm {
  priorityScore: number;
  priorityLevel: PriorityLevel;
  justification: string;
}

@Component({
  selector: 'ngx-resilience-section',
  standalone: true,
  imports: [CommonModule, RouterModule, NbCardModule, NbBadgeModule, NbButtonModule, NbIconModule, NbTooltipModule, NbSpinnerModule, NgxEchartsModule, ResilienceScenarioComponent],
  templateUrl: './resilience-section.component.html',
  styleUrls: ['./resilience-section.component.scss'],
})
export class ResilienceSectionComponent implements OnInit, OnDestroy {
  loading = true;
  result: ResilienceForecastResult | null = null;
  hasForecast = false;
  unavailableMessage = UNAVAILABLE_MESSAGE;

  confidenceBadgeStatus: ConfidenceBadgeStatus = 'basic';
  confidenceState: ConfidenceState = 'unavailable';
  confidenceLabel = '...';
  confidenceTooltip = '';

  globalScoreT1 = 0;
  globalChartOptions: any = {};

  sectorCards: SectorCardVm[] = [];
  priorityList: PriorityItemVm[] = [];
  allHighPriority = false;

  comparisonLoading = true;
  comparisonResult: ResilienceRegionalComparisonResult | null = null;
  hasComparison = false;
  comparisonUnavailableMessage = 'Comparaison régionale indisponible';
  comparisonChartOptions: any = {};

  private destroy$ = new Subject<void>();

  constructor(
    private resilienceService: ResilienceService,
    private dialogService: NbDialogService,
    private authService: AuthService
  ) {}

  get canEditNationalIndicators(): boolean {
    const role = this.authService.currentUserValue?.role;
    return role === UserRole.SUPERADMIN || role === UserRole.PFN;
  }

  ngOnInit(): void {
    this.resilienceService.getResilienceForecast(ISO_CODE)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        this.result = result;
        this.applyResult(result);
        this.loading = false;
      });

    this.resilienceService.getRegionalComparison(ISO_CODE)
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        this.comparisonResult = result;
        this.applyComparisonResult(result);
        this.comparisonLoading = false;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openConfidenceDetail(event: Event): void {
    event.stopPropagation();
    this.dialogService.open(ResilienceConfidenceDialogComponent, {
      context: {
        confidence: (this.result?.confidence ?? null) as ResilienceConfidence | null,
        yearsAvailable: this.result?.years_available ?? 0,
        iso3: ISO_CODE,
        unavailable: !this.result || !!this.result.unavailable,
        message: this.result?.message ?? '',
      },
      closeOnEsc: true,
      closeOnBackdropClick: true,
    });
  }

  toggleSectorDetail(card: SectorCardVm): void {
    card.expanded = !card.expanded;
  }

  private applyComparisonResult(result: ResilienceRegionalComparisonResult | null): void {
    if (!result || result.unavailable || !result.country || !result.region?.averages || !result.world?.averages) {
      this.hasComparison = false;
      this.comparisonUnavailableMessage = result?.message || 'Comparaison régionale indisponible';
      return;
    }

    this.hasComparison = true;

    const country = result.country;
    const region = result.region.averages;
    const world = result.world.averages;

    this.comparisonChartOptions = {
      color: ['#004577', '#006699', '#94a3b8'],
      tooltip: { trigger: 'axis' },
      legend: {
        data: [`Tunisie (${result.year})`, result.region.name, result.world.name],
        bottom: 0,
      },
      grid: { containLabel: true },
      xAxis: {
        type: 'category',
        data: COMPARISON_CATEGORIES.map(c => c.label),
      },
      yAxis: { type: 'value', min: 0, max: 100 },
      series: [
        {
          name: `Tunisie (${result.year})`,
          type: 'bar',
          data: COMPARISON_CATEGORIES.map(c => Math.round((country[c.key] ?? 0) * 100)),
        },
        {
          name: result.region.name,
          type: 'bar',
          data: COMPARISON_CATEGORIES.map(c => Math.round((region[c.key] ?? 0) * 100)),
        },
        {
          name: result.world.name,
          type: 'bar',
          data: COMPARISON_CATEGORIES.map(c => Math.round((world[c.key] ?? 0) * 100)),
        },
      ],
    };
  }

  private applyResult(result: ResilienceForecastResult | null): void {
    if (!result || result.unavailable || !result.forecast) {
      this.hasForecast = false;
      this.unavailableMessage = result?.message || UNAVAILABLE_MESSAGE;
      this.applyConfidence(result);
      return;
    }

    this.hasForecast = true;
    this.applyConfidence(result);
    this.buildGlobalBlock(result);
    this.buildSectorCards(result);
  }

  private applyConfidence(result: ResilienceForecastResult | null): void {
    if (!result || result.unavailable || !result.confidence) {
      this.confidenceState = 'unavailable';
      this.confidenceBadgeStatus = 'basic';
      this.confidenceLabel = 'Indisponible';
      this.confidenceTooltip = result?.message || UNAVAILABLE_MESSAGE;
      return;
    }

    this.confidenceTooltip = `${result.years_available} années de données disponibles`;

    switch (result.confidence) {
      case 'HIGH':
        this.confidenceState = 'high';
        this.confidenceBadgeStatus = 'success';
        this.confidenceLabel = 'Confiance élevée (HIGH)';
        break;
      case 'MEDIUM':
        this.confidenceState = 'medium';
        this.confidenceBadgeStatus = 'basic';
        this.confidenceLabel = 'Confiance moyenne (MEDIUM)';
        break;
      default:
        this.confidenceState = 'low';
        this.confidenceBadgeStatus = 'basic';
        this.confidenceLabel = 'Confiance faible (LOW)';
        break;
    }
  }

  private buildGlobalBlock(result: ResilienceForecastResult): void {
    const global = result.forecast!.global;
    const t1 = global.t1 * 100;
    const t2 = global.t2 * 100;
    const t3 = global.t3 * 100;
    this.globalScoreT1 = t1;

    this.globalChartOptions = {
      color: ['#006699'],
      tooltip: { trigger: 'axis' },
      grid: { containLabel: true },
      xAxis: { type: 'category', data: ['t+1', 't+2', 't+3'] },
      yAxis: { type: 'value', min: 0, max: 100 },
      series: [
        {
          name: 'Score global ND-GAIN',
          type: 'line',
          smooth: false,
          symbol: 'circle',
          symbolSize: 8,
          data: [t1, t2, t3],
        },
      ],
    };
  }

  private buildSectorCards(result: ResilienceForecastResult): void {
    const forecast = result.forecast!;

    const cards = SECTOR_META.map(meta => {
      const sectorForecast = forecast[meta.key];
      const scoreT1 = sectorForecast.t1 * 100;
      const scoreT3 = sectorForecast.t3 * 100;
      const status = computeSectorStatus(scoreT1, scoreT3);
      const content = RESILIENCE_SECTOR_CONTENT[meta.key];

      const card: SectorCardVm = {
        key: meta.key,
        label: meta.label,
        icon: meta.icon,
        scoreT1,
        scoreT3,
        status,
        message: generateSectorInsight(meta.label, scoreT1, scoreT3, status),
        description: content.description,
        indicatorExamples: content.indicatorExamples,
        // Generic adaptation pathways are only relevant once a sector is
        // flagged urgent/watch - an 'ok' sector has nothing to act on.
        recommendations: status === 'ok' ? [] : content.recommendations,
        riskImplication: content.riskImplication,
        expanded: false,
      };
      return card;
    });

    this.sectorCards = cards;

    this.priorityList = cards
      .map(card => {
        const priorityScore = computePriorityScore(card.scoreT1, card.scoreT3);
        const priorityLevel = computePriorityLevel(priorityScore);
        return {
          ...card,
          priorityScore,
          priorityLevel,
          justification: `${card.label} : ${card.message} — priorité ${priorityLevel}`,
        };
      })
      .sort((a, b) => b.priorityScore - a.priorityScore);

    this.allHighPriority = this.priorityList.every(item => item.priorityLevel === 'haute');
  }
}
