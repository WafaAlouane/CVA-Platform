   import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ActivityDataFormComponent } from './activity-data-form/activity-data-form.component';
import { CampaignsComponent } from './campaigns/campaigns.component';
import { FluxComponent } from './flux/flux.component';
import { SectorsComponent } from './sectors/sectors.component';
import { TechnologiesComponent } from './technologies/technologies.component';
import { TerritoriesComponent } from './territories/territories.component';

const routes: Routes = [
  { path: 'campaigns',     component: CampaignsComponent },
  { path: 'campaigns/:id/activity-data', component: ActivityDataFormComponent, data: { backTo: '/pages/referentials/campaigns' } },
  { path: 'flux',          component: FluxComponent },
  { path: 'sectors',       component: SectorsComponent },
  { path: 'technologies',  component: TechnologiesComponent },
  { path: 'territories',   component: TerritoriesComponent },
  { path: '', redirectTo: 'campaigns', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReferentialsRoutingModule {}
