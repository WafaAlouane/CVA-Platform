import { Component, Input } from '@angular/core';
import { NEWS_CATEGORY_ICON, NEWS_CATEGORY_LABEL, NewsItem, newsTimeAgo } from '../../../../@core/models/news.model';

@Component({
  selector: 'ngx-news-carbone',
  templateUrl: './news-carbone.component.html',
  styleUrls: ['./news-carbone.component.scss'],
})
export class NewsCarboneComponent {
  @Input() items: NewsItem[] = [];

  readonly categoryLabel = NEWS_CATEGORY_LABEL;
  readonly categoryIcon = NEWS_CATEGORY_ICON;

  get lastUpdated(): string | null {
    if (this.items.length === 0) return null;
    const mostRecent = this.items.reduce(
      (latest, item) => (new Date(item.fetched_at) > new Date(latest) ? item.fetched_at : latest),
      this.items[0].fetched_at,
    );
    return this.timeAgo(mostRecent);
  }

  timeAgo(dateStr: string | null): string {
    return newsTimeAgo(dateStr);
  }
}
