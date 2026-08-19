import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/technical/auth.service';
import { UserRole } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const currentUser = this.authService.currentUserValue;
    if (!currentUser) {
      this.router.navigate(['/auth/login']);
      return false;
    }

    const allowedRoles: UserRole[] = route.data['roles'] ?? [];
    const userRole = currentUser.role as UserRole;

    if (allowedRoles.length === 0 || allowedRoles.includes(userRole)) {
      return true;
    }

    // Rôle insuffisant → redirige vers dashboard
    this.router.navigate(['/pages/dashboard']);
    return false;
  }
}
