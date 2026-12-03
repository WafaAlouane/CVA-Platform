import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActivityData, VentilationLine, VentilationDimension } from '../../models/activity-data.model';
import { QualityReport } from '../../models/quality-report.model';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({
  providedIn: 'root'
})
export class ActivityDataService {
  private apiUrl = `${environment.apiUrl}/activity-data`;

  constructor(private http: HttpClient) {}

  findAll(page = 0, size = 20): Observable<PageResponse<ActivityData>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<ActivityData>>(this.apiUrl, { params });
  }

  findByCampaignId(campaignId: number, page = 0, size = 20): Observable<PageResponse<ActivityData>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<ActivityData>>(`${this.apiUrl}/campaign/${campaignId}`, { params });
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

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  submit(id: number): Observable<ActivityData> {
    return this.http.patch<ActivityData>(`${this.apiUrl}/${id}/submit`, {});
  }

  validate(id: number, comment?: string): Observable<ActivityData> {
    return this.http.patch<ActivityData>(`${this.apiUrl}/${id}/validate`, { comment });
  }

  reject(id: number, comment: string): Observable<ActivityData> {
    return this.http.patch<ActivityData>(`${this.apiUrl}/${id}/reject`, { comment });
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
