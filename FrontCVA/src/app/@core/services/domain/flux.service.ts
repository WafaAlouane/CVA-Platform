import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Flux } from '../../models/flux.model';

@Injectable({
  providedIn: 'root'
})
export class FluxService {
  private apiUrl = `${environment.apiUrl}/flux`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<Flux[]> {
    return this.http.get<Flux[]>(this.apiUrl);
  }

  findById(id: number): Observable<Flux> {
    return this.http.get<Flux>(`${this.apiUrl}/${id}`);
  }

  create(flux: Flux): Observable<Flux> {
    return this.http.post<Flux>(this.apiUrl, flux);
  }

  update(id: number, flux: Flux): Observable<Flux> {
    return this.http.put<Flux>(`${this.apiUrl}/${id}`, flux);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
