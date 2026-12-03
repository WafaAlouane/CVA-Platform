import { TestBed } from '@angular/core/testing';
import { HttpClient, HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { JwtInterceptor } from './jwt.interceptor';
import { AuthService } from '../services/technical/auth.service';

describe('JwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getToken']);

    TestBed.configureTestingModule({
    imports: [],
    providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
    ]
});

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should add an Authorization header when a token is present', () => {
    authServiceSpy.getToken.and.returnValue('my-jwt-token');

    http.get('/api/whoami').subscribe();

    const req = httpMock.expectOne('/api/whoami');
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-jwt-token');
    req.flush({});
  });

  it('should not add an Authorization header when there is no token', () => {
    authServiceSpy.getToken.and.returnValue(null);

    http.get('/api/whoami').subscribe();

    const req = httpMock.expectOne('/api/whoami');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });
});
