import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TerritoriesComponent } from './territories/territories.component';
import { SectorsComponent } from './sectors/sectors.component';
import { TechnologiesComponent } from './technologies/technologies.component';
import { FluxComponent } from './flux/flux.component';
import { CampaignsComponent } from './campaigns/campaigns.component';

const routes: Routes = [
  {
    path: 'territories',
    component: TerritoriesComponent,
  },
  {
    path: 'sectors',
    component: SectorsComponent,
  },
  {
    path: 'technologies',
    component: TechnologiesComponent,
  },
  {
    path: 'flux',
    component: FluxComponent,
  },
  {
    path: 'campaigns',
    component: CampaignsComponent,
  },
  {
    path: 'campaigns/:campaignId/activity-data',
    loadChildren: () => import('../activity-data/activity-data.module').then(m => m.ActivityDataModule),
  },
  {
    path: '',
    redirectTo: 'territories',
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReferentialsRoutingModule {}
