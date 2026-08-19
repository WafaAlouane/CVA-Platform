import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
  ResilienceForecastResult,
  ResilienceLatestRealValuesResult,
  ResilienceNationalIndicatorsDto,
  ResilienceRegionalComparisonResult,
  ResilienceScenarioRequest,
  ResilienceScenarioResult,
} from '../../models/resilience.model';

@Injectable({
  providedIn: 'root'
})
export class ResilienceService {
  private apiUrl = `${environment.apiUrl}/country`;

  constructor(private http: HttpClient) {}

  /**
   * Never propagates an error to the caller: on failure returns null so the
   * widget can fall back to a neutral state without blocking the dashboard.
   */
  getResilienceForecast(isoCode: string): Observable<ResilienceForecastResult | null> {
    return this.http.get<ResilienceForecastResult>(`${this.apiUrl}/${isoCode}/resilience-forecast`).pipe(
      catchError(() => of(null))
    );
  }

  getRegionalComparison(isoCode: string): Observable<ResilienceRegionalComparisonResult | null> {
    return this.http.get<ResilienceRegionalComparisonResult>(`${this.apiUrl}/${isoCode}/resilience-regional-comparison`).pipe(
      catchError(() => of(null))
    );
  }

  /**
   * Unlike the read-only widgets above, form submission errors must reach
   * the caller (to show a toast) rather than being swallowed - so no
   * catchError here.
   */
  getNationalIndicators(): Observable<ResilienceNationalIndicatorsDto[]> {
    return this.http.get<ResilienceNationalIndicatorsDto[]>(`${environment.apiUrl}/resilience/national-indicators`);
  }

  submitNationalIndicators(dto: ResilienceNationalIndicatorsDto): Observable<ResilienceNationalIndicatorsDto> {
    return this.http.post<ResilienceNationalIndicatorsDto>(`${environment.apiUrl}/resilience/national-indicators`, dto);
  }

  getLatestRealValues(isoCode: string): Observable<ResilienceLatestRealValuesResult | null> {
    return this.http.get<ResilienceLatestRealValuesResult>(`${this.apiUrl}/${isoCode}/resilience-latest-real-values`).pipe(
      catchError(() => of(null))
    );
  }

  runScenario(isoCode: string, overrides: ResilienceScenarioRequest): Observable<ResilienceScenarioResult | null> {
    return this.http.post<ResilienceScenarioResult>(`${this.apiUrl}/${isoCode}/resilience-scenario`, overrides).pipe(
      catchError(() => of(null))
    );
  }
}
