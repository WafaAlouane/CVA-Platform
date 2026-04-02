import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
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

  getTerritoriesFromCsv(): Observable<any[]> {
    return forkJoin({
      regions: this.http.get('assets/data/regions.csv', { responseType: 'text' }),
      communes: this.http.get('assets/data/communes.csv', { responseType: 'text' })
    }).pipe(
      map(({ regions, communes }) => {
        const regionsData = this.parseCsv(regions);
        const communesData = this.parseCsv(communes);

        return regionsData.map(region => {
          const regionIdStr = region.id ? region.id.padStart(2, '0') : '';
          const regionCode = `TN-${regionIdStr}`;
          
          return {
            id: region.id,
            code: regionCode,
            nom: region.nom,
            type: 'Région',
            parent: 'TN',
            population: Number(region.population),
            superficie: Number(region.superficie),
            children: communesData
              .filter(c => c.region_id === region.id)
              .map(c => ({
                id: c.id,
                code: `TN-COM-${c.id}`,
                nom: c.commune,
                type: 'Commune',
                parent: regionCode,
                population: Number(c.population),
                superficie: Number(c.superficie),
                unite_superficie: c.unite_superficie
              }))
          };
        });
      })
    );
  }

  private parseCsv(csvText: string): any[] {
    const lines = csvText.split('\n').filter(line => line.trim().length > 0);
    if (lines.length === 0) return [];
    
    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).map(line => {
      const values = line.split(',');
      const obj: any = {};
      headers.forEach((header, index) => {
        obj[header] = values[index] ? values[index].trim() : '';
      });
      return obj;
    });
  }
}
