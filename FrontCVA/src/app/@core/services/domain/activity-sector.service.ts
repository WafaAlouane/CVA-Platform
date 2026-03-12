import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActivitySector } from '../../models/activity-sector.model';

/**
 * Service for Activity Sectors (economic/final-use sectors).
 * 
 * Activity sectors are used for L2 ventilation in activity data breakdown:
 * - Industry: Industrial activities
 * - Transport: Transportation sector
 * - Buildings: Residential and commercial buildings
 * - Agriculture: Agricultural activities
 * - Waste: Waste management
 * 
 * NOT to be confused with IPCC sectors which are regulatory categories.
 */
@Injectable({
  providedIn: 'root'
})
export class ActivitySectorService {
  private apiUrl = `${environment.apiUrl}/activity-sectors`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<ActivitySector[]> {
    return this.http.get<ActivitySector[]>(this.apiUrl);
  }

  findActive(): Observable<ActivitySector[]> {
    return this.http.get<ActivitySector[]>(`${this.apiUrl}/active`);
  }

  findById(id: number): Observable<ActivitySector> {
    return this.http.get<ActivitySector>(`${this.apiUrl}/${id}`);
  }

  create(sector: ActivitySector): Observable<ActivitySector> {
    return this.http.post<ActivitySector>(this.apiUrl, sector);
  }

  update(id: number, sector: ActivitySector): Observable<ActivitySector> {
    return this.http.put<ActivitySector>(`${this.apiUrl}/${id}`, sector);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
