import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Technology } from '../../models/technology.model';

@Injectable({
  providedIn: 'root'
})
export class TechnologyService {
  private apiUrl = `${environment.apiUrl}/technologies`;

  constructor(private http: HttpClient) {}

  findAll(sectorId?: number): Observable<Technology[]> {
    let params = new HttpParams();
    if (sectorId) {
      params = params.set('sectorId', sectorId.toString());
    }
    return this.http.get<Technology[]>(this.apiUrl, { params });
  }

  findById(id: number): Observable<Technology> {
    return this.http.get<Technology>(`${this.apiUrl}/${id}`);
  }

  findBySectorId(sectorId: number): Observable<Technology[]> {
    return this.http.get<Technology[]>(`${this.apiUrl}/sector/${sectorId}`);
  }

  create(technology: Technology): Observable<Technology> {
    return this.http.post<Technology>(this.apiUrl, technology);
  }

  update(id: number, technology: Technology): Observable<Technology> {
    return this.http.put<Technology>(`${this.apiUrl}/${id}`, technology);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
