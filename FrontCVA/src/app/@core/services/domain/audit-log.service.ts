import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuditLog } from '../../models/audit-log.model';
import { PageResponse } from './user.service';

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private apiUrl = `${environment.apiUrl}/audit-logs`;

  constructor(private http: HttpClient) {}

  getAll(
    page = 0,
    size = 30,
    entityType?: string,
    action?: string,
  ): Observable<PageResponse<AuditLog>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);
    if (entityType) params = params.set('entityType', entityType);
    if (action)     params = params.set('action', action);
    return this.http.get<PageResponse<AuditLog>>(this.apiUrl, { params });
  }

  getByEntity(entityType: string, entityId: number): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(
      `${this.apiUrl}/entity/${entityType}/${entityId}`);
  }

  getByUser(userId: number): Observable<AuditLog[]> {
    return this.http.get<AuditLog[]>(`${this.apiUrl}/user/${userId}`);
  }
}
