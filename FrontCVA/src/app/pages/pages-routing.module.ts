import { RouterModule, Routes } from '@angular/router';
import { NgModule } from '@angular/core';

import { PagesComponent } from './pages.component';
import { DashboardComponent } from './dashboard/dashboard.component';
// import { ECommerceComponent } from './e-commerce/e-commerce.component';
import { NotFoundComponent } from './miscellaneous/not-found/not-found.component';
import { AuthGuard } from '../@core/guards/auth.guard';
import { RoleGuard } from '../@core/guards/role.guard';
import { MustChangePasswordGuard } from '../@core/guards/must-change-password.guard';
import { ProfileComponent } from './profile/profile.component';

const routes: Routes = [{
  path: '',
  component: PagesComponent,
  canActivate: [AuthGuard, MustChangePasswordGuard],
  children: [
    {
      path: 'dashboard',
      component: DashboardComponent,
    },
    {
      path: 'profile',
      component: ProfileComponent,
    },
    // {
    //   path: 'e-commerce',
    //   component: ECommerceComponent,
    // },
    {
      path: 'referentials',
      loadChildren: () => import('./referentials/referentials.module')
        .then(m => m.ReferentialsModule),
    },
    {
      path: 'news-carbone',
      loadChildren: () => import('./news-carbone/news-carbone-page.module')
        .then(m => m.NewsCarbonePageModule),
    },
    {
      path: 'resilience',
      loadComponent: () => import('./resilience/resilience-section.component')
        .then(m => m.ResilienceSectionComponent),
    },
    {
      path: 'sig',
      loadComponent: () => import('./sig/sig-map.component')
        .then(m => m.SigMapComponent),
    },
    {
      path: 'resilience/national-indicators',
      canActivate: [RoleGuard],
      data: { roles: ['SUPERADMIN', 'PFN'] },
      loadComponent: () => import('./resilience/resilience-indicators-form.component')
        .then(m => m.ResilienceIndicatorsFormComponent),
    },
    {
      // Redirect old activity-data route to campaigns
      path: 'activity-data',
      redirectTo: 'referentials/campaigns',
      pathMatch: 'full',
    },
    // MODULES SUPPRIMÉS - Commentés pour éviter les erreurs
    // {
    //   path: 'layout',
    //   loadChildren: () => import('./layout/layout.module')
    //     .then(m => m.LayoutModule),
    // },
    // {
    //   path: 'forms',
    //   loadChildren: () => import('./forms/forms.module')
    //     .then(m => m.FormsModule),
    // },
    // {
    //   path: 'ui-features',
    //   loadChildren: () => import('./ui-features/ui-features.module')
    //     .then(m => m.UiFeaturesModule),
    // },
    // {
    //   path: 'modal-overlays',
    //   loadChildren: () => import('./modal-overlays/modal-overlays.module')
    //     .then(m => m.ModalOverlaysModule),
    // },
    // {
    //   path: 'extra-components',
    //   loadChildren: () => import('./extra-components/extra-components.module')
    //     .then(m => m.ExtraComponentsModule),
    // },
    {
      path: 'maps',
      loadChildren: () => import('./maps/maps.module')
        .then(m => m.MapsModule),
    },
    {
      path: 'users',
      canActivate: [RoleGuard],
      data: { roles: ['SUPERADMIN', 'PFN'] },
      loadChildren: () => import('./users/users.module')
        .then(m => m.UsersModule),
    },
    {
      path: 'audit-log',
      canActivate: [RoleGuard],
      data: { roles: ['SUPERADMIN', 'PFN'] },
      loadChildren: () => import('./audit-log/audit-log.module')
        .then(m => m.AuditLogModule),
    },
    // {
    //   path: 'charts',
    //   loadChildren: () => import('./charts/charts.module')
    //     .then(m => m.ChartsModule),
    // },
    // {
    //   path: 'editors',
    //   loadChildren: () => import('./editors/editors.module')
    //     .then(m => m.EditorsModule),
    // },
    // {
    //   path: 'tables',
    //   loadChildren: () => import('./tables/tables.module')
    //     .then(m => m.TablesModule),
    // },
    {
      path: 'miscellaneous',
      loadChildren: () => import('./miscellaneous/miscellaneous.module')
        .then(m => m.MiscellaneousModule),
    },
    {
      path: '',
      redirectTo: 'dashboard',
      pathMatch: 'full',
    },
    {
      path: '**',
      component: NotFoundComponent,
    },
  ],
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PagesRoutingModule {
}
