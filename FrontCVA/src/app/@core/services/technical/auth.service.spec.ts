import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AuthService } from './auth.service';
import { NotificationService } from '../domain/notification.service';
import { LoginResponse, UserRole } from '../../models/user.model';
import { environment } from '../../../../environments/environment';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

/** Construit un faux JWT (header.payload.signature) avec l'expiration voulue,
 * suffisant pour tester la logique de décodage côté client (pas de vérif de signature ici). */
function fakeJwt(expiresInSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS512', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    sub: 'admin@cva.tn',
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  }));
  return `${header}.${payload}.fake-signature`;
}

describe('AuthService', () => {
  let httpMock: HttpTestingController;
  let notificationServiceSpy: jasmine.SpyObj<NotificationService>;

  beforeEach(() => {
    localStorage.clear();
    notificationServiceSpy = jasmine.createSpyObj('NotificationService', ['startPolling', 'stopPolling']);

    TestBed.configureTestingModule({
    imports: [],
    providers: [
        AuthService,
        { provide: NotificationService, useValue: notificationServiceSpy },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
    ]
});

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  // AuthService lit localStorage une seule fois, dans son constructeur : on doit donc
  // toujours préparer localStorage AVANT d'injecter le service dans chaque test,
  // plutôt que de réutiliser une instance créée dans un beforeEach partagé.
  function createService(): AuthService {
    return TestBed.inject(AuthService);
  }

  describe('isAuthenticated', () => {
    it('should return false when no user is stored', () => {
      const service = createService();
      expect(service.isAuthenticated()).toBeFalse();
    });

    it('should return true for a valid, non-expired token', () => {
      const user: LoginResponse = {
        token: fakeJwt(3600), type: 'Bearer', id: 1, email: 'admin@cva.tn',
        firstName: 'Admin', lastName: 'CVA', role: UserRole.SUPERADMIN, mustChangePassword: false,
      };
      localStorage.setItem('currentUser', JSON.stringify(user));

      const service = createService();

      expect(service.isAuthenticated()).toBeTrue();
    });

    it('should return false and clear storage for an expired token', () => {
      const user: LoginResponse = {
        token: fakeJwt(-3600), type: 'Bearer', id: 1, email: 'admin@cva.tn',
        firstName: 'Admin', lastName: 'CVA', role: UserRole.SUPERADMIN, mustChangePassword: false,
      };
      localStorage.setItem('currentUser', JSON.stringify(user));

      const service = createService();

      expect(service.isAuthenticated()).toBeFalse();
      expect(localStorage.getItem('currentUser')).toBeNull();
    });

    it('should return false for a malformed token without throwing', () => {
      const user: LoginResponse = {
        token: 'not-a-real-jwt', type: 'Bearer', id: 1, email: 'admin@cva.tn',
        firstName: 'Admin', lastName: 'CVA', role: UserRole.SUPERADMIN, mustChangePassword: false,
      };
      localStorage.setItem('currentUser', JSON.stringify(user));

      const service = createService();

      expect(() => service.isAuthenticated()).not.toThrow();
      expect(service.isAuthenticated()).toBeFalse();
    });
  });

  describe('login', () => {
    it('should store the user, start notification polling, and expose it as currentUserValue', () => {
      const service = createService();
      const credentials = { email: 'admin@cva.tn', password: 'secret' };
      const response: LoginResponse = {
        token: fakeJwt(3600), type: 'Bearer', id: 1, email: 'admin@cva.tn',
        firstName: 'Admin', lastName: 'CVA', role: UserRole.SUPERADMIN, mustChangePassword: false,
      };

      service.login(credentials).subscribe(result => {
        expect(result).toEqual(response);
        expect(service.currentUserValue).toEqual(response);
        expect(notificationServiceSpy.startPolling).toHaveBeenCalled();
        expect(JSON.parse(localStorage.getItem('currentUser')!)).toEqual(response);
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      expect(req.request.method).toBe('POST');
      req.flush(response);
    });

    it('should fall back to demo mode when the backend is unreachable and app is not in production', () => {
      const service = createService();
      const credentials = { email: 'demo@cva-platform.tn', password: 'whatever' };

      service.login(credentials).subscribe(result => {
        expect(result.role).toBe(UserRole.PFN);
        expect(service.isDemoMode).toBeTrue();
      });

      const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
      req.error(new ProgressEvent('error'), { status: 0 });
    });
  });

  describe('logout', () => {
    it('should clear storage, reset currentUser, and stop notification polling', () => {
      localStorage.setItem('currentUser', JSON.stringify({ token: fakeJwt(3600) }));
      localStorage.setItem('token', 'legacy-token');
      const service = createService();

      service.logout();

      expect(localStorage.getItem('currentUser')).toBeNull();
      expect(localStorage.getItem('token')).toBeNull();
      expect(service.currentUserValue).toBeNull();
      expect(notificationServiceSpy.stopPolling).toHaveBeenCalled();
    });
  });

  describe('getToken', () => {
    it('should return null when no user is stored', () => {
      const service = createService();
      expect(service.getToken()).toBeNull();
    });
  });
});
