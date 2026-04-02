import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActivityData, VentilationLine, VentilationDimension } from '../../models/activity-data.model';
import { InstallationBilanLine } from '../../models/activity-data.model';
import { QualityReport } from '../../models/quality-report.model';

@Injectable({
  providedIn: 'root'
})
export class ActivityDataService {
  private apiUrl = `${environment.apiUrl}/activity-data`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<ActivityData[]> {
    return this.http.get<ActivityData[]>(this.apiUrl);
  }

  findByCampaignId(campaignId: number): Observable<ActivityData[]> {
    return this.http.get<ActivityData[]>(`${this.apiUrl}/campaign/${campaignId}`);
  }

  findById(id: number): Observable<ActivityData> {
    return this.http.get<ActivityData>(`${this.apiUrl}/${id}`);
  }

  create(activityData: ActivityData): Observable<ActivityData> {
    return this.http.post<ActivityData>(this.apiUrl, activityData);
  }

  update(id: number, activityData: ActivityData): Observable<ActivityData> {
    return this.http.put<ActivityData>(`${this.apiUrl}/${id}`, activityData);
  }

  addVentilations(id: number, dimension: VentilationDimension, ventilations: VentilationLine[]): Observable<ActivityData> {
    const params = new HttpParams().set('dimension', dimension);
    return this.http.post<ActivityData>(`${this.apiUrl}/${id}/ventilations`, ventilations, { params });
  }

  replaceInstallationBilan(id: number, lines: InstallationBilanLine[]): Observable<ActivityData> {
    return this.http.post<ActivityData>(`${this.apiUrl}/${id}/installation-bilan`, lines);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Get quality report for an activity data entry.
   * Validates ventilation requirements and data consistency.
   * @param id ActivityData ID
   * @param tolerance Optional tolerance percentage (default 0.5%)
   */
  getQualityReport(id: number, tolerance?: number): Observable<QualityReport> {
    let params = new HttpParams();
    if (tolerance !== undefined) {
      params = params.set('tolerance', tolerance.toString());
    }
    return this.http.get<QualityReport>(`${this.apiUrl}/${id}/quality-report`, { params });
  }
}
