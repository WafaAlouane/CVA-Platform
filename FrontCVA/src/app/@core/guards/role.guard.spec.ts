import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { RoleGuard } from './role.guard';
import { AuthService } from '../services/technical/auth.service';
import { LoginResponse, UserRole } from '../models/user.model';

describe('RoleGuard', () => {
  let guard: RoleGuard;
  let authServiceSpy: { currentUserValue: LoginResponse | null };
  let router: Router;

  const user = (role: UserRole): LoginResponse => ({
    token: 't', type: 'Bearer', id: 1, email: 'u@cva.tn',
    firstName: 'U', lastName: 'Ser', role, mustChangePassword: false,
  });

  function routeWithRoles(roles: UserRole[]) {
    return { data: { roles } } as any;
  }

  beforeEach(() => {
    authServiceSpy = { currentUserValue: null };

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        RoleGuard,
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });

    guard = TestBed.inject(RoleGuard);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
  });

  it('should redirect to login when no user is connected', () => {
    authServiceSpy.currentUserValue = null;

    const result = guard.canActivate(routeWithRoles([UserRole.SUPERADMIN]));

    expect(result).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('should allow access when no roles are required on the route', () => {
    authServiceSpy.currentUserValue = user(UserRole.ACTOR_A);

    const result = guard.canActivate(routeWithRoles([]));

    expect(result).toBeTrue();
  });

  it('should allow access when the user role is in the allowed list', () => {
    authServiceSpy.currentUserValue = user(UserRole.PFN);

    const result = guard.canActivate(routeWithRoles([UserRole.PFN, UserRole.SUPERADMIN]));

    expect(result).toBeTrue();
  });

  it('should deny access and redirect to dashboard when the role is not allowed', () => {
    authServiceSpy.currentUserValue = user(UserRole.ACTOR_A);

    const result = guard.canActivate(routeWithRoles([UserRole.SUPERADMIN]));

    expect(result).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/pages/dashboard']);
  });
});
