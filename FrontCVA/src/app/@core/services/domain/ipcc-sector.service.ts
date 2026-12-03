import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { IpccSector } from '../../models/ipcc-sector.model';

/**
 * Service for IPCC Sectors (UNFCCC regulatory categories).
 * 
 * IPCC sectors are used for Flux classification according to GIEC/UNFCCC guidelines:
 * - 1: Energy
 * - 2: Industrial Processes and Product Use (IPPU)
 * - 3: Agriculture
 * - 4: Land Use, Land-Use Change and Forestry (LULUCF)
 * - 5: Waste
 */
@Injectable({
  providedIn: 'root'
})
export class IpccSectorService {
  private apiUrl = `${environment.apiUrl}/ipcc-sectors`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<IpccSector[]> {
    return this.http.get<IpccSector[]>(this.apiUrl);
  }

  getAll(): Observable<IpccSector[]> {
    return this.findAll();
  }

  findActive(): Observable<IpccSector[]> {
    return this.http.get<IpccSector[]>(`${this.apiUrl}/active`);
  }

  findById(id: number): Observable<IpccSector> {
    return this.http.get<IpccSector>(`${this.apiUrl}/${id}`);
  }

  create(sector: IpccSector): Observable<IpccSector> {
    return this.http.post<IpccSector>(this.apiUrl, sector);
  }

  update(id: number, sector: IpccSector): Observable<IpccSector> {
    return this.http.put<IpccSector>(`${this.apiUrl}/${id}`, sector);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
