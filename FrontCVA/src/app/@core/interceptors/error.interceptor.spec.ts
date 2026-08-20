import { TestBed } from '@angular/core/testing';
import { HttpClient, HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { ErrorInterceptor } from './error.interceptor';
import { AuthService } from '../services/technical/auth.service';

describe('ErrorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['logout']);

    TestBed.configureTestingModule({
    imports: [RouterTestingModule],
    providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
    ]
});

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
  });

  afterEach(() => httpMock.verify());

  it('on 401 from /auth/login, should surface a friendly message WITHOUT logging out', (done) => {
    http.post('/api/auth/login', {}).subscribe({
      error: (err) => {
        expect(err.message).toBe('Email ou mot de passe incorrect');
        expect(authServiceSpy.logout).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
        done();
      },
    });

    httpMock.expectOne('/api/auth/login').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
  });

  it('on 401 from any other endpoint, should log out and redirect to login', (done) => {
    http.get('/api/activity-data').subscribe({
      error: (err) => {
        expect(err.message).toBe('Session expirée, veuillez vous reconnecter');
        expect(authServiceSpy.logout).toHaveBeenCalled();
        expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
        done();
      },
    });

    httpMock.expectOne('/api/activity-data').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
  });

  it('on a network-level failure (status 0), should surface "Backend non disponible"', (done) => {
    http.get('/api/activity-data').subscribe({
      error: (err) => {
        expect(err.message).toBe('Backend non disponible');
        done();
      },
    });

    httpMock.expectOne('/api/activity-data').error(new ProgressEvent('error'), { status: 0 });
  });

  it('on a generic server error, should surface the backend-provided message', (done) => {
    http.get('/api/activity-data').subscribe({
      error: (err) => {
        expect(err.message).toBe('Erreur interne du serveur');
        done();
      },
    });

    httpMock.expectOne('/api/activity-data').flush(
      { message: 'Erreur interne du serveur' },
      { status: 500, statusText: 'Internal Server Error' },
    );
  });
});
