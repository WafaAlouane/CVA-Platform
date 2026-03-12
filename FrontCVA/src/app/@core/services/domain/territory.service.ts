import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Territory, TerritoryType } from '../../models/territory.model';

/**
 * Service for Territory operations (READ-ONLY).
 * Territories are seeded from official CSV data - they cannot be created/updated/deleted manually.
 */
@Injectable({
  providedIn: 'root'
})
export class TerritoryService {
  private apiUrl = `${environment.apiUrl}/territories`;

  constructor(private http: HttpClient) {}

  findAll(type?: TerritoryType): Observable<Territory[]> {
    let params = new HttpParams();
    if (type) {
      params = params.set('type', type);
    }
    return this.http.get<Territory[]>(this.apiUrl, { params });
  }

  findById(id: number): Observable<Territory> {
    return this.http.get<Territory>(`${this.apiUrl}/${id}`);
  }

  findByCode(code: string): Observable<Territory> {
    return this.http.get<Territory>(`${this.apiUrl}/code/${code}`);
  }

  getCountries(): Observable<Territory[]> {
    return this.http.get<Territory[]>(`${this.apiUrl}/countries`);
  }

  getRegions(): Observable<Territory[]> {
    return this.findAll(TerritoryType.REGION);
  }

  getRegionsByCountry(countryId: number): Observable<Territory[]> {
    return this.http.get<Territory[]>(`${this.apiUrl}/countries/${countryId}/regions`);
  }

  getCommunes(): Observable<Territory[]> {
    return this.findAll(TerritoryType.COMMUNE);
  }

  getCommunesByRegion(regionId: number): Observable<Territory[]> {
    return this.http.get<Territory[]>(`${this.apiUrl}/regions/${regionId}/communes`);
  }

  getChildren(parentId: number): Observable<Territory[]> {
    return this.http.get<Territory[]>(`${this.apiUrl}/${parentId}/children`);
  }

  search(query: string): Observable<Territory[]> {
    return this.http.get<Territory[]>(`${this.apiUrl}/search`, { params: { q: query } });
  }

  // Territories for ventilation selection
  getTerritoriesForVentilation(): Observable<Territory[]> {
    return this.http.get<Territory[]>(`${this.apiUrl}/ventilation`);
  }
}
