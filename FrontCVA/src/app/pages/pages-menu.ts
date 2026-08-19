import { NbMenuItem } from '@nebular/theme';

export const MENU_ITEMS: NbMenuItem[] = [
  {
    title: 'Dashboard',
    icon: 'home-outline',
    link: '/pages/dashboard',
    home: true,
  },
  {
    title: 'Actualité carbone',
    icon: 'globe-outline',
    link: '/pages/news-carbone',
  },
  {
    title: 'Résilience climatique',
    icon: 'trending-up-outline',
    link: '/pages/resilience',
  },
  {
    title: 'Carte territoriale',
    icon: 'map-outline',
    link: '/pages/sig',
  },
  {
    title: 'Référentiels',
    icon: 'book-outline',
    link: '/pages/referentials/territories',
    expanded: true,
    children: [
      { title: 'Territoires', icon: 'map-outline', link: '/pages/referentials/territories' },
      { title: 'Secteurs', icon: 'grid-outline', link: '/pages/referentials/sectors' },
      { title: 'Technologies', icon: 'hard-drive-outline', link: '/pages/referentials/technologies' },
      { title: 'Flux', icon: 'activity-outline', link: '/pages/referentials/flux' },
      { title: 'Campagnes', icon: 'calendar-outline', link: '/pages/referentials/campaigns' },
    ],
  },
  {
    title: 'Administration',
    icon: 'settings-outline',
    link: '/pages/users',
    expanded: true,
    children: [
      { title: 'Utilisateurs', icon: 'people-outline', link: '/pages/users' },
      { title: 'Historique', icon: 'clock-outline', link: '/pages/audit-log' },
    ],
  },
];
