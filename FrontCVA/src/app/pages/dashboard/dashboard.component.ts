import { Component, OnInit, OnDestroy } from '@angular/core';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AuthService } from '../../@core/services/technical/auth.service';
import { UserService } from '../../@core/services/domain/user.service';
import { CampaignService } from '../../@core/services/domain/campaign.service';
import { IpccSectorService } from '../../@core/services/domain/ipcc-sector.service';
import { FluxService } from '../../@core/services/domain/flux.service';
import { TechnologyService } from '../../@core/services/domain/technology.service';
import { DashboardService, DashboardStats } from '../../@core/services/domain/dashboard.service';
import { NewsService } from '../../@core/services/domain/news.service';
import { NewsItem } from '../../@core/models/news.model';
import { LoginResponse, UserRole } from '../../@core/models/user.model';
import {
  InsightsService,
  KpiSummary,
  YearlyEvolutionPoint,
  SectorBreakdownPoint,
  SectorYearBreakdownPoint,
  TopFluxPoint,
} from './services/insights.service';

interface StatCard {
  label: string;
  value: number | string;
  icon: string;
  status: string;
  link: string;
}

@Component({
  selector: 'ngx-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  currentUser: LoginResponse | null = null;
  loading = true;
  stats: StatCard[] = [];
  activityStats: DashboardStats | null = null;

  insightsLoading = true;
  kpiSummary: KpiSummary | null = null;
  yearlyEvolution: YearlyEvolutionPoint[] = [];
  sectorBreakdown: SectorBreakdownPoint[] = [];
  sectorYearBreakdown: SectorYearBreakdownPoint[] = [];
  topFlux: TopFluxPoint[] = [];
  totalIpccSectorsInReferential = 0;

  newsItems: NewsItem[] = [];
  private newsSubscription?: Subscription;

  readonly quickActions = [
    { label: 'Territoires',   icon: 'map-outline',        link: '/pages/referentials/territories'  },
    { label: 'Secteurs',      icon: 'layers-outline',     link: '/pages/referentials/sectors'      },
    { label: 'Technologies',  icon: 'settings-2-outline', link: '/pages/referentials/technologies' },
    { label: 'Flux GES',      icon: 'activity-outline',   link: '/pages/referentials/flux'         },
    { label: 'Campagnes',     icon: 'calendar-outline',   link: '/pages/referentials/campaigns'    },
    { label: 'Utilisateurs',  icon: 'people-outline',     link: '/pages/users'                     },
  ];

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private campaignService: CampaignService,
    private ipccSectorService: IpccSectorService,
    private fluxService: FluxService,
    private technologyService: TechnologyService,
    private dashboardService: DashboardService,
    private insightsService: InsightsService,
    private newsService: NewsService,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.currentUserValue;
    this.loadStats();
    this.loadInsights();
    this.newsSubscription = this.newsService.items.subscribe((items) => (this.newsItems = items));
    this.newsService.startPolling();
  }

  ngOnDestroy(): void {
    this.newsSubscription?.unsubscribe();
    this.newsService.stopPolling();
  }

  get isAdmin(): boolean {
    const role = this.currentUser?.role;
    return role === UserRole.SUPERADMIN || role === UserRole.PFN;
  }

  get filteredQuickActions() {
    const role = this.currentUser?.role;
    const isAdmin = role === UserRole.SUPERADMIN || role === UserRole.PFN;
    return this.quickActions.filter(a =>
      a.link !== '/pages/users' || isAdmin
    );
  }

  private loadStats(): void {
    forkJoin({
      users:          this.userService.getAll().pipe(map(r => r.content), catchError(() => of([]))),
      campaigns:      this.campaignService.findAll().pipe(catchError(() => of([]))),
      ipccSectors:    this.ipccSectorService.findAll().pipe(catchError(() => of([]))),
      flux:           this.fluxService.findAll().pipe(catchError(() => of([]))),
      technologies:   this.technologyService.findAll().pipe(catchError(() => of([]))),
      dashboardStats: this.dashboardService.getStats().pipe(catchError(() => of(null))),
    }).subscribe(({ users, campaigns, ipccSectors, flux, technologies, dashboardStats }) => {
      const activeUsers = users.filter((u: any) => u.active).length;

      this.activityStats = dashboardStats;
      this.totalIpccSectorsInReferential = ipccSectors.length;

      this.stats = [
        {
          label:  'Utilisateurs actifs',
          value:  `${activeUsers} / ${users.length}`,
          icon:   'people-outline',
          status: 'primary',
          link:   '/pages/users',
        },
        {
          label:  'Campagnes',
          value:  campaigns.length,
          icon:   'calendar-outline',
          status: 'success',
          link:   '/pages/referentials/campaigns',
        },
        {
          label:  'Secteurs IPCC',
          value:  ipccSectors.length,
          icon:   'layers-outline',
          status: 'info',
          link:   '/pages/referentials/sectors',
        },
        {
          label:  'Flux GES',
          value:  flux.length,
          icon:   'activity-outline',
          status: 'warning',
          link:   '/pages/referentials/flux',
        },
        {
          label:  'Technologies',
          value:  technologies.length,
          icon:   'settings-2-outline',
          status: 'danger',
          link:   '/pages/referentials/technologies',
        },
      ];

      if (dashboardStats) {
        const activityCards: StatCard[] = [
          {
            label:  'Données soumises',
            value:  dashboardStats.submitted,
            icon:   'checkmark-circle-outline',
            status: 'warning',
            link:   '/pages/referentials/campaigns',
          },
          {
            label:  'Données validées',
            value:  dashboardStats.validated,
            icon:   'checkmark-circle-2-outline',
            status: 'success',
            link:   '/pages/referentials/campaigns',
          },
          {
            label:  'Données rejetées',
            value:  dashboardStats.rejected,
            icon:   'close-circle-outline',
            status: 'danger',
            link:   '/pages/referentials/campaigns',
          },
          {
            label:  'Total mes données',
            value:  dashboardStats.totalData,
            icon:   'file-text-outline',
            status: 'info',
            link:   '/pages/referentials/campaigns',
          },
        ];
        this.stats = [...activityCards, ...this.stats];
      }

      this.loading = false;
    });
  }

  private loadInsights(): void {
    forkJoin({
      kpiSummary: this.insightsService.getKpiSummary().pipe(catchError(() => of(null))),
      yearlyEvolution: this.insightsService.getYearlyEvolution().pipe(catchError(() => of([]))),
      sectorBreakdown: this.insightsService.getSectorBreakdown().pipe(catchError(() => of([]))),
      sectorYearBreakdown: this.insightsService.getSectorYearBreakdown().pipe(catchError(() => of([]))),
      topFlux: this.insightsService.getTopFlux().pipe(catchError(() => of([]))),
    }).subscribe(({ kpiSummary, yearlyEvolution, sectorBreakdown, sectorYearBreakdown, topFlux }) => {
      this.kpiSummary = kpiSummary;
      this.yearlyEvolution = yearlyEvolution;
      this.sectorBreakdown = sectorBreakdown;
      this.sectorYearBreakdown = sectorYearBreakdown;
      this.topFlux = topFlux;
      this.insightsLoading = false;
    });
  }
}
