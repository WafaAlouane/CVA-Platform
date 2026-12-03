import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { NewsItem } from '../../models/news.model';

/**
 * 15 min : le backend (ai-service) ne se rafraichit lui-meme que toutes les
 * 6h (voir NewsRefreshScheduler cote BackCVA), inutile de poller aussi vite
 * que les notifications (30s).
 */
const POLL_INTERVAL_MS = 15 * 60_000;

/**
 * Un seul flux partagé (items$) alimente à la fois le widget compact du
 * dashboard et la page complète /pages/news-carbone : pas d'appel réseau
 * distinct par vue, juste une liste plus généreuse que les ~10 nécessaires
 * au widget pour que la page complète ait de quoi paginer/filtrer.
 */
const DEFAULT_LIMIT = 30;

@Injectable({ providedIn: 'root' })
export class NewsService {
  private apiUrl = `${environment.apiUrl}/news`;

  private items$ = new BehaviorSubject<NewsItem[]>([]);
  items = this.items$.asObservable();

  private pollingInterval: ReturnType<typeof setInterval> | null = null;

  constructor(private http: HttpClient) {}

  startPolling(): void {
    this.fetchLatest();
    this.pollingInterval = setInterval(() => this.fetchLatest(), POLL_INTERVAL_MS);
  }

  stopPolling(): void {
    if (this.pollingInterval !== null) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  getLatest(limit: number = DEFAULT_LIMIT): Observable<NewsItem[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<NewsItem[]>(`${this.apiUrl}/latest`, { params }).pipe(
      catchError(() => of([])),
    );
  }

  private fetchLatest(): void {
    this.getLatest().subscribe((items) => this.items$.next(items));
  }
}
