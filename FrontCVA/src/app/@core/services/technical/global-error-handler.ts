import { ErrorHandler, Injectable, Injector, NgZone } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NbToastrService } from '@nebular/theme';

/**
 * Capture les erreurs JavaScript non gerees (bug dans un composant, valeur
 * null inattendue, etc.) qui, par defaut, ne font que s'afficher dans la
 * console du navigateur sans que personne ne s'en rende compte. Ce handler :
 *  - journalise l'erreur de facon lisible (utile pour le support/debug) ;
 *  - affiche un toast discret a l'utilisateur pour qu'il sache que quelque
 *    chose s'est mal passe, plutot qu'un ecran silencieusement casse.
 *
 * Les erreurs HTTP (HttpErrorResponse) sont deja gerees par ErrorInterceptor
 * (401, backend indisponible, etc.) : on les ignore ici pour eviter les
 * doublons de notification.
 *
 * NbToastrService est recupere via Injector (et non par injection directe
 * dans le constructeur) pour eviter un cycle de dependances au demarrage de
 * l'application, ErrorHandler etant instancie tres tot.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private injector: Injector, private zone: NgZone) {}

  handleError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      // Deja gere par ErrorInterceptor.
      console.error('[GlobalErrorHandler] Erreur HTTP (deja geree par ErrorInterceptor) :', error);
      return;
    }

    console.error('[GlobalErrorHandler] Erreur non geree :', error);

    try {
      const toastr = this.injector.get(NbToastrService);
      const message = this.extractMessage(error);
      // NgZone.run : le toast doit etre declenche dans la zone Angular pour
      // que l'UI se mette a jour correctement (l'erreur peut survenir en
      // dehors de la zone, ex. dans un callback tiers).
      this.zone.run(() => {
        toastr.danger(message, 'Une erreur inattendue est survenue', { duration: 6000 });
      });
    } catch {
      // Si NbToastrService n'est pas encore disponible (tres tot au
      // demarrage), on se contente du log console ci-dessus.
    }
  }

  private extractMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message || 'Erreur inconnue';
    }
    return String(error);
  }
}
