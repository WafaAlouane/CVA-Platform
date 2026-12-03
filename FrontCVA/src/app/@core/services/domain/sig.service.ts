import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SigTerritory } from '../../models/sig.model';

@Injectable({
  providedIn: 'root'
})
export class SigService {
  private apiUrl = `${environment.apiUrl}/sig`;

  constructor(private http: HttpClient) {}

  getTerritories(): Observable<SigTerritory[]> {
    return this.http.get<SigTerritory[]>(`${this.apiUrl}/territories`);
  }
}
