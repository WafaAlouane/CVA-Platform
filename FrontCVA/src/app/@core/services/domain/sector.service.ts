import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Sector } from '../../models/sector.model';

/**
 * Generic Sector service for backward compatibility.
 * 
 * Now points to /api/activity-sectors endpoint.
 * For new code, prefer using:
 * - ActivitySectorService: for L2 ventilation (economic sectors)
 * - IpccSectorService: for regulatory inventory (UNFCCC categories)
 * 
 * @deprecated Use ActivitySectorService or IpccSectorService instead
 */
@Injectable({
  providedIn: 'root'
})
export class SectorService {
  // Points to activity-sectors for backward compatibility
  private apiUrl = `${environment.apiUrl}/activity-sectors`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<Sector[]> {
    return this.http.get<Sector[]>(this.apiUrl);
  }

  findActive(): Observable<Sector[]> {
    return this.http.get<Sector[]>(`${this.apiUrl}/active`);
  }

  findById(id: number): Observable<Sector> {
    return this.http.get<Sector>(`${this.apiUrl}/${id}`);
  }

  create(sector: Sector): Observable<Sector> {
    return this.http.post<Sector>(this.apiUrl, sector);
  }

  update(id: number, sector: Sector): Observable<Sector> {
    return this.http.put<Sector>(`${this.apiUrl}/${id}`, sector);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
