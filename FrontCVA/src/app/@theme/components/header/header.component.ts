import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NbMediaBreakpointsService, NbMenuService, NbSidebarService, NbThemeService } from '@nebular/theme';
import { Location } from '@angular/common';

import { LayoutService } from '../../../@core/utils';
import { AuthService } from '../../../@core/services/technical/auth.service';
import { NotificationService } from '../../../@core/services/domain/notification.service';
import { ActivityDataService } from '../../../@core/services/domain/activity-data.service';
import { Notification } from '../../../@core/models/notification.model';
import { filter, map, takeUntil } from 'rxjs/operators';
import { Observable, Subject } from 'rxjs';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';

const ROOT_PAGE_URLS = ['/pages/dashboard'];

@Component({
  selector: 'ngx-header',
  styleUrls: ['./header.component.scss'],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit, OnDestroy {

  private destroy$: Subject<void> = new Subject<void>();
  userPictureOnly: boolean = false;
  user: any;

  userMenu = [ { title: 'Profile' }, { title: 'Log out' } ];

  // Notifications
  unreadCount$: Observable<number>;
  notifications: Notification[] = [];
  showPanel = false;

  // Back navigation
  showBackButton = false;
  sidebarLeftOffset = '276px';
  private backTo: string | null = null;
  private static readonly SIDEBAR_TAG = 'menu-sidebar';

  constructor(
    private sidebarService: NbSidebarService,
    private menuService: NbMenuService,
    private themeService: NbThemeService,
    private authService: AuthService,
    private layoutService: LayoutService,
    private breakpointService: NbMediaBreakpointsService,
    private router: Router,
    private notificationService: NotificationService,
    private activityDataService: ActivityDataService,
    private location: Location,
  ) {
    this.unreadCount$ = this.notificationService.unreadCount;
  }

  ngOnInit() {
    this.authService.currentUser
      .pipe(takeUntil(this.destroy$))
      .subscribe((loginResponse) => {
        const savedAvatar = localStorage.getItem('userAvatar') || null;
        if (loginResponse) {
          this.user = {
            name: `${loginResponse.firstName || ''} ${loginResponse.lastName || ''}`.trim()
              || loginResponse.email || 'Utilisateur',
            picture: savedAvatar,
          };
        } else {
          this.user = { name: 'Invité', picture: null };
        }
      });

    const { xl } = this.breakpointService.getBreakpointsMap();
    this.themeService.onMediaQueryChange()
      .pipe(
        map(([, currentBreakpoint]) => currentBreakpoint.width < xl),
        takeUntil(this.destroy$),
      )
      .subscribe((isLessThanXl: boolean) => this.userPictureOnly = isLessThanXl);

    this.menuService.onItemClick()
      .pipe(takeUntil(this.destroy$))
      .subscribe((event) => {
        if (event.item.title === 'Log out') {
          this.authService.logout();
          this.router.navigate(['/auth/login']);
        } else if (event.item.title === 'Profile') {
          this.router.navigate(['/pages/profile']);
        }
      });

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntil(this.destroy$),
      )
      .subscribe(() => this.updateBackButtonState());
    this.updateBackButtonState();

    this.sidebarService.onToggle()
      .pipe(takeUntil(this.destroy$))
      .subscribe((event) => {
        if (event.tag === HeaderComponent.SIDEBAR_TAG) {
          setTimeout(() => this.updateSidebarLeftOffset());
        }
      });
    this.sidebarService.onCompact()
      .pipe(takeUntil(this.destroy$))
      .subscribe((event) => {
        if (event.tag === HeaderComponent.SIDEBAR_TAG) {
          setTimeout(() => this.updateSidebarLeftOffset());
        }
      });
    setTimeout(() => this.updateSidebarLeftOffset());
  }

  // ── Back navigation ──────────────────────────────────────────────────────
  private updateBackButtonState(): void {
    const url = this.router.url.split('?')[0].split('#')[0];
    this.showBackButton = !ROOT_PAGE_URLS.includes(url);
    this.backTo = this.getLeafRouteSnapshot().data['backTo'] ?? null;
  }

  // Measures the real position of the content column rather than assuming
  // a fixed sidebar width — the sidebar has 3 possible widths (expanded,
  // compacted, and 0 when collapsed off-canvas on small screens), and only
  // this element's actual position reflects the currently active one.
  private updateSidebarLeftOffset(): void {
    const column = document.querySelector('nb-layout-column');
    if (column) {
      this.sidebarLeftOffset = `${column.getBoundingClientRect().left + 20}px`;
    }
  }

  private getLeafRouteSnapshot(): ActivatedRouteSnapshot {
    let snapshot = this.router.routerState.snapshot.root;
    while (snapshot.firstChild) {
      snapshot = snapshot.firstChild;
    }
    return snapshot;
  }

  goBack(): boolean {
    if (this.backTo) {
      this.router.navigateByUrl(this.backTo);
    } else {
      this.location.back();
    }
    return false;
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Ferme le panel sur tout clic document
  @HostListener('document:click')
  closePanel(): void {
    this.showPanel = false;
  }

  togglePanel(event: Event): void {
    event.stopPropagation();
    if (!this.showPanel) {
      this.loadNotifications();
    } else {
      this.showPanel = false;
    }
  }

  loadNotifications(): void {
    this.notificationService.getUnread().subscribe({
      next: (list) => {
        this.notifications = list;
        this.showPanel = true;
      },
      error: () => { this.showPanel = true; },
    });
  }

  markAllRead(): void {
    this.notificationService.markAllAsRead().subscribe(() => {
      this.notifications = this.notifications.map(n => ({ ...n, read: true }));
    });
  }

  goToNotification(n: Notification, event: Event): void {
    event.stopPropagation();

    if (!n.read) {
      this.notificationService.markAsRead(n.id).subscribe({
        next: () => { n.read = true; },
        error: () => { n.read = true; },
      });
    }

    this.showPanel = false;

    if (n.entityType === 'ActivityData' && n.entityId) {
      this.activityDataService.findById(n.entityId).subscribe({
        next: (data) => {
          this.router.navigate(
            ['/pages/referentials/campaigns', data.campaignId, 'activity-data'],
            { queryParams: { highlight: n.entityId } },
          );
        },
        error: () => {
          this.router.navigate(['/pages/referentials/campaigns']);
        },
      });
    }
  }

  getTypeStatus(type: string): string {
    const map: Record<string, string> = {
      SUCCESS: 'success',
      WARNING: 'warning',
      DANGER:  'danger',
      INFO:    'info',
    };
    return map[type] ?? 'basic';
  }

  toggleSidebar(): boolean {
    this.sidebarService.toggle(true, 'menu-sidebar');
    this.layoutService.changeLayoutSize();
    return false;
  }

  navigateHome() {
    this.menuService.navigateHome();
    return false;
  }
}
