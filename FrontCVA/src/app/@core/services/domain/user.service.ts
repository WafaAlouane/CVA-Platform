import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { User } from '../../models/user.model';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getAll(page = 0, size = 20, sortBy = 'createdAt', sortDir = 'desc'): Observable<PageResponse<User>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('sortBy', sortBy)
      .set('sortDir', sortDir);
    return this.http.get<PageResponse<User>>(this.apiUrl, { params });
  }

  getById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  /** Retourne le profil de l'utilisateur connecté via GET /api/users/me. */
  getMe(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  update(id: number, data: Partial<User>): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${id}`, data);
  }

  /** Met à jour le profil de l'utilisateur connecté via PATCH /api/users/me. */
  updateMe(data: { firstName?: string; lastName?: string; email?: string; phone?: string }): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/me`, data);
  }

  toggleActive(id: number): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${id}/toggle-active`, {});
  }

  resetCredentials(id: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/${id}/reset-credentials`, {});
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  create(data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    role: string;
    ipccSectorId?: number;
  }): Observable<User> {
    return this.http.post<User>(`${environment.apiUrl}/auth/register`, data);
  }
}
