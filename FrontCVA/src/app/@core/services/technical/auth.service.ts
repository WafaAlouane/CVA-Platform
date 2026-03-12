import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest, User } from '../../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<LoginResponse | null>;
  public currentUser: Observable<LoginResponse | null>;

  constructor(private http: HttpClient) {
    let storedUser: LoginResponse | null = null;
    try {
      const storedUserString = localStorage.getItem('currentUser');
      storedUser = storedUserString ? JSON.parse(storedUserString) : null;
    } catch (error) {
      console.error('Error parsing stored user:', error);
      localStorage.removeItem('currentUser');
    }
    
    this.currentUserSubject = new BehaviorSubject<LoginResponse | null>(storedUser);
    this.currentUser = this.currentUserSubject.asObservable();
  }

  private createDemoSession(): LoginResponse {
    const demoUser: LoginResponse = {
      id: 1,
      email: 'demo@cva-platform.tn',
      firstName: 'Utilisateur',
      lastName: 'Demo',
      token: 'demo-token-' + Date.now(),
      type: 'Bearer',
      role: 'PFN'
    };
    localStorage.setItem('currentUser', JSON.stringify(demoUser));
    localStorage.setItem('token', demoUser.token);
    return demoUser;
  }

  public get currentUserValue(): LoginResponse | null {
    return this.currentUserSubject.value;
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        map(response => {
          localStorage.setItem('currentUser', JSON.stringify(response));
          localStorage.setItem('token', response.token);
          this.currentUserSubject.next(response);
          return response;
        }),
        // Fallback en mode demo UNIQUEMENT si le backend est inaccessible (pas en cas de mauvaises credentials)
        catchError(error => {
          const isBackendDown = error.message === 'Backend non disponible' || error.status === 0;
          if (!environment.production && isBackendDown) {
            console.warn('Backend non disponible, utilisation du mode demo');
            const demoUser = this.createDemoSession();
            this.currentUserSubject.next(demoUser);
            return of(demoUser);
          }
          throw error;
        })
      );
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token;
  }

  register(data: RegisterRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/register`, data)
      .pipe(
        map(response => {
          localStorage.setItem('currentUser', JSON.stringify(response));
          localStorage.setItem('token', response.token);
          this.currentUserSubject.next(response);
          return response;
        })
      );
  }
}
