// 🔧 SERVICE EXEMPLE - Copier et adapter selon vos besoins

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

/**
 * Service API générique
 * Adaptez l'URL de base et les méthodes selon votre backend
 */
@Injectable({
  providedIn: 'root'
})
export class ApiService {

  // ⚙️ CONFIGURATION - Modifiez selon votre API
  private readonly API_URL = 'https://votre-api.com/api';
  
  constructor(private http: HttpClient) { }

  // 📖 Méthode GET - Récupérer des données
  getData<T>(endpoint: string): Observable<T> {
    return this.http.get<T>(`${this.API_URL}/${endpoint}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  // 📝 Méthode POST - Créer une ressource
  postData<T>(endpoint: string, data: any): Observable<T> {
    return this.http.post<T>(`${this.API_URL}/${endpoint}`, data)
      .pipe(
        catchError(this.handleError)
      );
  }

  // ✏️ Méthode PUT - Mettre à jour une ressource
  updateData<T>(endpoint: string, data: any): Observable<T> {
    return this.http.put<T>(`${this.API_URL}/${endpoint}`, data)
      .pipe(
        catchError(this.handleError)
      );
  }

  // 🗑️ Méthode DELETE - Supprimer une ressource
  deleteData<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.API_URL}/${endpoint}`)
      .pipe(
        catchError(this.handleError)
      );
  }

  // 🔐 Méthode avec authentification (JWT Token)
  getDataWithAuth<T>(endpoint: string, token: string): Observable<T> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    return this.http.get<T>(`${this.API_URL}/${endpoint}`, { headers })
      .pipe(
        catchError(this.handleError)
      );
  }

  // ⚠️ Gestion des erreurs
  private handleError(error: any) {
    console.error('Erreur API:', error);
    
    let errorMessage = 'Une erreur est survenue';
    
    if (error.error instanceof ErrorEvent) {
      // Erreur côté client
      errorMessage = `Erreur: ${error.error.message}`;
    } else {
      // Erreur côté serveur
      errorMessage = `Code: ${error.status}\nMessage: ${error.message}`;
    }
    
    return throwError(() => new Error(errorMessage));
  }
}

// 💡 EXEMPLE D'UTILISATION dans un composant:
/*

import { ApiService } from './api.service';

export class MyComponent implements OnInit {
  
  data: any[] = [];
  loading = false;
  error: string | null = null;

  constructor(private apiService: ApiService) {}

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.loading = true;
    this.error = null;
    
    this.apiService.getData<any[]>('users').subscribe({
      next: (result) => {
        this.data = result;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.message;
        this.loading = false;
      }
    });
  }

  createItem(item: any) {
    this.apiService.postData('users', item).subscribe({
      next: (result) => {
        console.log('Créé:', result);
        this.loadData(); // Recharger la liste
      },
      error: (err) => {
        console.error('Erreur:', err);
      }
    });
  }
}

*/
