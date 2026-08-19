import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface KpiSummary {
  totalDeclarations: number;
  validatedDeclarations: number;
  validationRate: number;
  distinctIpccSectors: number;
  currentYear: number;
  currentYearDeclarations: number;
  previousYearDeclarations: number;
  yearOverYearChangePercent: number | null;
  averageValidationDelayDays: number | null;
}

export interface YearlyEvolutionPoint {
  year: number;
  declarationCount: number;
  validationRate: number;
}

export interface SectorBreakdownPoint {
  ipccSectorCode: string;
  ipccSectorName: string;
  declarationCount: number;
}

export interface SectorYearBreakdownPoint {
  year: number;
  ipccSectorCode: string;
  ipccSectorName: string;
  declarationCount: number;
}

export interface TopFluxPoint {
  fluxCode: string;
  fluxName: string;
  declarationCount: number;
}

export interface RecentActivityItem {
  fluxName: string;
  status: 'DRAFT' | 'SUBMITTED' | 'VALIDATED' | 'REJECTED';
  occurredAt: string;
  actorName: string;
}

export interface BenchmarkSectorReference {
  ipccSectorCode: string;
  ipccSectorName: string;
  referenceEmissionSharePercent: number;
}

export interface BenchmarkData {
  meta: {
    seriesLabel: string;
    unit: string;
    note: string;
    source: string;
    year: number;
  };
  sectors: BenchmarkSectorReference[];
}

@Injectable({ providedIn: 'root' })
export class InsightsService {
  constructor(private http: HttpClient) {}

  getKpiSummary(): Observable<KpiSummary> {
    return this.http.get<KpiSummary>(`${environment.apiUrl}/insights/kpi-summary`);
  }

  getYearlyEvolution(): Observable<YearlyEvolutionPoint[]> {
    return this.http.get<YearlyEvolutionPoint[]>(`${environment.apiUrl}/insights/yearly-evolution`);
  }

  getSectorBreakdown(): Observable<SectorBreakdownPoint[]> {
    return this.http.get<SectorBreakdownPoint[]>(`${environment.apiUrl}/insights/sector-breakdown`);
  }

  getSectorYearBreakdown(): Observable<SectorYearBreakdownPoint[]> {
    return this.http.get<SectorYearBreakdownPoint[]>(`${environment.apiUrl}/insights/sector-breakdown-by-year`);
  }

  getTopFlux(limit = 5): Observable<TopFluxPoint[]> {
    return this.http.get<TopFluxPoint[]>(`${environment.apiUrl}/insights/top-flux`, {
      params: { limit: String(limit) },
    });
  }

  getRecentActivity(limit = 8): Observable<RecentActivityItem[]> {
    return this.http.get<RecentActivityItem[]>(`${environment.apiUrl}/insights/recent-activity`, {
      params: { limit: String(limit) },
    });
  }

  getSectorBenchmark(): Observable<BenchmarkData> {
    return this.http.get<BenchmarkData>('assets/data/dashboard-benchmark.json');
  }
}
