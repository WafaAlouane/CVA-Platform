import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { CoherenceResult } from '../../models/coherence.model';

@Injectable({
  providedIn: 'root'
})
export class CoherenceService {
  private apiUrl = `${environment.apiUrl}/activity-data`;

  constructor(private http: HttpClient) {}

  /**
   * Never propagates an error to the caller: on failure returns null so the
   * badge can fall back to a neutral state without blocking the validation
   * screen (submit/validate/reject stay unaffected).
   */
  getCoherence(activityDataId: number): Observable<CoherenceResult | null> {
    return this.http.get<CoherenceResult>(`${this.apiUrl}/${activityDataId}/coherence`).pipe(
      catchError(() => of(null))
    );
  }
}
