import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest, UserRole } from '../../models/user.model';
import { NotificationService } from '../domain/notification.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  /** Vrai uniquement quand le backend est inaccessible et qu'on utilise un faux token local. */
  isDemoMode = false;

  private currentUserSubject: BehaviorSubject<LoginResponse | null>;
  public currentUser: Observable<LoginResponse | null>;

  constructor(
    private http: HttpClient,
    private notificationService: NotificationService,
  ) {
    let storedUser: LoginResponse | null = null;
    try {
      const raw = localStorage.getItem('currentUser');
      storedUser = raw ? JSON.parse(raw) : null;
    } catch {
      localStorage.removeItem('currentUser');
    }

    this.currentUserSubject = new BehaviorSubject<LoginResponse | null>(storedUser);
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public get currentUserValue(): LoginResponse | null {
    return this.currentUserSubject.value;
  }

  // ---------------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------------

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials).pipe(
      map(response => {
        localStorage.setItem('currentUser', JSON.stringify(response));
        this.currentUserSubject.next(response);
        this.isDemoMode = false;
        this.notificationService.startPolling();
        return response;
      }),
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

  // Cette méthode est réservée à l'usage interne (SUPERADMIN via users.component)
  // Elle n'est plus appelée depuis RegisterComponent
  register(data: RegisterRequest): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/register`, data);
  }

  /** Met à jour le currentUser en mémoire et dans localStorage en une seule opération. */
  refreshUser(updated: LoginResponse): void {
    localStorage.setItem('currentUser', JSON.stringify(updated));
    this.currentUserSubject.next(updated);
  }

  /** Changement du mot de passe de l'utilisateur connecté (ancien mot de passe requis). */
  changePassword(oldPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/auth/change-password`, { oldPassword, newPassword }).pipe(
      map(() => {
        const current = this.currentUserValue;
        if (current) {
          this.refreshUser({ ...current, mustChangePassword: false });
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    this.currentUserSubject.next(null);
    this.isDemoMode = false;
    this.notificationService.stopPolling();
  }

  // ---------------------------------------------------------------------------
  // Token
  // ---------------------------------------------------------------------------

  /** Lit le token depuis currentUser — plus de clé 'token' séparée. */
  getToken(): string | null {
    return this.currentUserValue?.token ?? null;
  }

  /**
   * Vérifie que l'utilisateur est authentifié ET que son token n'est pas expiré.
   * En mode démo le token n'est pas un JWT réel donc on skip la vérification d'expiration.
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    if (this.isDemoMode) return true;

    try {
      const payloadBase64 = token.split('.')[1];
      const payload = JSON.parse(atob(payloadBase64));
      if (payload.exp * 1000 < Date.now()) {
        this.logout();
        return false;
      }
      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Privé
  // ---------------------------------------------------------------------------

  private createDemoSession(): LoginResponse {
    const demoUser: LoginResponse = {
      id: 1,
      email: 'demo@cva-platform.tn',
      firstName: 'Utilisateur',
      lastName: 'Demo',
      token: 'demo-token-' + Date.now(),
      type: 'Bearer',
      role: UserRole.PFN,
      mustChangePassword: false
    };
    localStorage.setItem('currentUser', JSON.stringify(demoUser));
    this.isDemoMode = true;
    return demoUser;
  }
}
