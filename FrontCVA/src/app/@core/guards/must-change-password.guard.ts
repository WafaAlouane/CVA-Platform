import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/technical/auth.service';

/** Bloque l'accès à /pages/** tant que l'utilisateur n'a pas changé son mot de passe temporaire. */
@Injectable({ providedIn: 'root' })
export class MustChangePasswordGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean {
    const currentUser = this.authService.currentUserValue;

    if (currentUser?.mustChangePassword) {
      this.router.navigate(['/auth/change-password']);
      return false;
    }

    return true;
  }
}
