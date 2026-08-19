import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { MustChangePasswordGuard } from './must-change-password.guard';
import { AuthService } from '../services/technical/auth.service';
import { LoginResponse, UserRole } from '../models/user.model';

describe('MustChangePasswordGuard', () => {
  let guard: MustChangePasswordGuard;
  let authServiceSpy: { currentUserValue: LoginResponse | null };
  let router: Router;

  beforeEach(() => {
    authServiceSpy = { currentUserValue: null };

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        MustChangePasswordGuard,
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });

    guard = TestBed.inject(MustChangePasswordGuard);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate');
  });

  it('should allow access when there is no connected user', () => {
    authServiceSpy.currentUserValue = null;

    expect(guard.canActivate()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should allow access when the user does not need to change their password', () => {
    authServiceSpy.currentUserValue = {
      token: 't', type: 'Bearer', id: 1, email: 'u@cva.tn',
      firstName: 'U', lastName: 'Ser', role: UserRole.ACTOR_A, mustChangePassword: false,
    };

    expect(guard.canActivate()).toBeTrue();
  });

  it('should block access and redirect to /auth/change-password when mustChangePassword is true', () => {
    authServiceSpy.currentUserValue = {
      token: 't', type: 'Bearer', id: 1, email: 'u@cva.tn',
      firstName: 'U', lastName: 'Ser', role: UserRole.ACTOR_A, mustChangePassword: true,
    };

    const result = guard.canActivate();

    expect(result).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/change-password']);
  });
});
