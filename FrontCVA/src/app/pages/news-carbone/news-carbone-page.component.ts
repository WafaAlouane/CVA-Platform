import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { NewsService } from '../../@core/services/domain/news.service';
import {
  NEWS_CATEGORY_ICON,
  NEWS_CATEGORY_LABEL,
  NewsCategory,
  NewsItem,
  newsTimeAgo,
} from '../../@core/models/news.model';

type CategoryFilter = NewsCategory | 'ALL';

interface CategoryCount {
  category: NewsCategory;
  label: string;
  count: number;
}

const PAGE_SIZE = 10;

/**
 * Precision affichee dans l'etat vide filtre, uniquement pour les
 * categories dont la source de donnees n'est pas encore branchee. Ne pas
 * generaliser a toutes les categories : pour REGLEMENTATION/RAPPORT_SCIENTIFIQUE
 * (RSS deja actifs) ou AUTRE, un decompte a 0 est juste un fait du moment,
 * pas une limitation technique connue.
 */
const CATEGORY_EMPTY_HINT: Partial<Record<NewsCategory, string>> = {
  PRIX_MARCHE:
    'Cette catégorie nécessite une source de données de marché carbone en temps réel (ex: EU ETS), non encore connectée.',
};

@Component({
  selector: 'ngx-news-carbone-page',
  templateUrl: './news-carbone-page.component.html',
  styleUrls: ['./news-carbone-page.component.scss'],
})
export class NewsCarbonePageComponent implements OnInit, OnDestroy {
  allItems: NewsItem[] = [];
  activeFilter: CategoryFilter = 'ALL';
  visibleCount = PAGE_SIZE;

  private subscription?: Subscription;

  readonly categoryLabel = NEWS_CATEGORY_LABEL;
  readonly categoryIcon = NEWS_CATEGORY_ICON;

  readonly filters: { key: CategoryFilter; label: string }[] = [
    { key: 'ALL', label: 'Tout' },
    { key: 'REGLEMENTATION', label: NEWS_CATEGORY_LABEL.REGLEMENTATION },
    { key: 'PRIX_MARCHE', label: NEWS_CATEGORY_LABEL.PRIX_MARCHE },
    { key: 'RAPPORT_SCIENTIFIQUE', label: NEWS_CATEGORY_LABEL.RAPPORT_SCIENTIFIQUE },
    { key: 'AUTRE', label: NEWS_CATEGORY_LABEL.AUTRE },
  ];

  constructor(private newsService: NewsService) {}

  ngOnInit(): void {
    this.subscription = this.newsService.items.subscribe((items) => (this.allItems = items));
    this.newsService.startPolling();
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.newsService.stopPolling();
  }

  setFilter(filter: CategoryFilter): void {
    this.activeFilter = filter;
    this.visibleCount = PAGE_SIZE;
  }

  loadMore(): void {
    this.visibleCount += PAGE_SIZE;
  }

  timeAgo(dateStr: string | null): string {
    return newsTimeAgo(dateStr);
  }

  get filteredItems(): NewsItem[] {
    if (this.activeFilter === 'ALL') return this.allItems;
    return this.allItems.filter((item) => item.category === this.activeFilter);
  }

  get visibleItems(): NewsItem[] {
    return this.filteredItems.slice(0, this.visibleCount);
  }

  get hasMore(): boolean {
    return this.visibleCount < this.filteredItems.length;
  }

  /** N'a de sens que lorsque filteredItems est vide sur un filtre de catégorie précis. */
  get emptyFilterMessage(): string {
    if (this.activeFilter === 'ALL') {
      return 'Aucune actualité disponible pour le moment.';
    }
    const label = this.categoryLabel[this.activeFilter];
    const hint = CATEGORY_EMPTY_HINT[this.activeFilter];
    const base = `Aucune actualité de ${label} disponible pour le moment.`;
    return hint ? `${base} ${hint}` : base;
  }

  get lastUpdated(): string | null {
    if (this.allItems.length === 0) return null;
    const mostRecent = this.allItems.reduce(
      (latest, item) => (new Date(item.fetched_at) > new Date(latest) ? item.fetched_at : latest),
      this.allItems[0].fetched_at,
    );
    return this.timeAgo(mostRecent);
  }

  /** Items is_significant en priorité ; sinon les plus récents, en "à la une". */
  get spotlightItems(): NewsItem[] {
    const significant = this.allItems.filter((item) => item.is_significant);
    const source = significant.length > 0 ? significant : this.allItems;
    return [...source]
      .sort((a, b) => new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime())
      .slice(0, 3);
  }

  get hasSignificantSpotlight(): boolean {
    return this.allItems.some((item) => item.is_significant);
  }

  get categoryCounts(): CategoryCount[] {
    const counts: Record<NewsCategory, number> = {
      REGLEMENTATION: 0,
      PRIX_MARCHE: 0,
      RAPPORT_SCIENTIFIQUE: 0,
      AUTRE: 0,
    };
    for (const item of this.allItems) counts[item.category]++;
    // Toutes les catégories sont affichées, y compris à 0 : un utilisateur doit
    // voir d'un coup d'œil qu'une catégorie est vide sans avoir à cliquer le filtre.
    return (Object.keys(counts) as NewsCategory[])
      .map((category) => ({ category, label: this.categoryLabel[category], count: counts[category] }))
      .sort((a, b) => b.count - a.count);
  }
}
