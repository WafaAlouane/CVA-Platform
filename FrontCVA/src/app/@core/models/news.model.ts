export type NewsCategory = 'PRIX_MARCHE' | 'REGLEMENTATION' | 'RAPPORT_SCIENTIFIQUE' | 'AUTRE';

/**
 * Mirrors exactly the JSON returned by GET /api/news/latest (BackCVA
 * NewsController), itself a proxy of ai-service's GET /news/latest.
 * Field names are kept in snake_case to stay faithful to that contract.
 */
export interface NewsItem {
  id: number;
  title: string;
  url: string;
  source: string;
  category: NewsCategory;
  ipcc_sector_id: number | null;
  summary: string | null;
  is_significant: boolean;
  published_at: string | null;
  fetched_at: string;
}

/**
 * Libellé et icône par catégorie, partagés entre le widget compact du
 * dashboard (ngx-news-carbone) et la page complète (ngx-news-carbone-page)
 * pour garantir une cohérence visuelle totale entre les deux vues.
 */
export const NEWS_CATEGORY_LABEL: Record<NewsCategory, string> = {
  PRIX_MARCHE: 'Prix marché',
  REGLEMENTATION: 'Réglementation',
  RAPPORT_SCIENTIFIQUE: 'Rapport scientifique',
  AUTRE: 'Autre',
};

export const NEWS_CATEGORY_ICON: Record<NewsCategory, string> = {
  REGLEMENTATION: 'file-text-outline',
  PRIX_MARCHE: 'trending-up-outline',
  RAPPORT_SCIENTIFIQUE: 'award-outline',
  AUTRE: 'globe-outline',
};

export function newsTimeAgo(dateStr: string | null): string {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMin = Math.round(diffMs / 60_000);
  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `il y a ${diffH}h`;
  const diffJ = Math.round(diffH / 24);
  return `il y a ${diffJ}j`;
}
