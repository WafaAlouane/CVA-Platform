import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/technical/auth.service';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Ne pas rediriger vers login pour les erreurs 401 sur les appels de données
        // Seulement rediriger si c'est une erreur sur l'endpoint de login lui-même
        const isLoginRequest = request.url.includes('/auth/login');
        
        if (error.status === 401) {
          // Si c'est une erreur 401 sur le login, c'est normal (mauvais credentials)
          if (isLoginRequest) {
            return throwError(() => new Error('Email ou mot de passe incorrect'));
          }
          
          // Pour les autres appels API avec 401, ne pas déconnecter automatiquement
          // L'utilisateur reste connecté, on affiche juste une erreur
          console.warn('API returned 401 - Token may be invalid or backend issue:', request.url);
          return throwError(() => new Error('Accès non autorisé - veuillez vous reconnecter'));
        }
        
        // Erreur de connexion (backend down)
        if (error.status === 0) {
          console.warn('Backend non disponible:', request.url);
          return throwError(() => new Error('Backend non disponible'));
        }

        const errorMessage = error.error?.message || error.message || 'Une erreur est survenue';
        return throwError(() => new Error(errorMessage));
      })
    );
  }
}
