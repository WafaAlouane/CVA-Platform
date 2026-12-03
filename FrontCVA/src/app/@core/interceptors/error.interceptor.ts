import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/technical/auth.service';
import { Router } from '@angular/router';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          const isLoginRequest = request.url.includes('/auth/login');

          if (isLoginRequest) {
            // Mauvais identifiants — on remonte juste l'erreur, pas de logout
            return throwError(new Error('Email ou mot de passe incorrect'));
          }

          // Token expiré ou invalide sur n'importe quel autre appel → déconnexion
          this.authService.logout();
          this.router.navigate(['/auth/login']);
          return throwError(new Error('Session expirée, veuillez vous reconnecter'));
        }

        if (error.status === 0) {
          return throwError(new Error('Backend non disponible'));
        }

        const errorMessage = error.error?.message || error.message || 'Une erreur est survenue';
        return throwError(new Error(errorMessage));
      })
    );
  }
}
