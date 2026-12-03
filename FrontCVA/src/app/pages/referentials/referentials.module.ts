import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NbCardModule, NbSelectModule, NbIconModule, NbButtonModule, NbBadgeModule, NbInputModule, NbSpinnerModule, NbAlertModule, NbCheckboxModule, NbTooltipModule, NbTabsetModule } from '@nebular/theme';

import { ReferentialsRoutingModule } from './referentials-routing.module';
import { TerritoriesComponent } from './territories/territories.component';
import { SectorsComponent } from './sectors/sectors.component';
import { TechnologiesComponent } from './technologies/technologies.component';
import { FluxComponent } from './flux/flux.component';
import { CampaignsComponent } from './campaigns/campaigns.component';
import { ActivityDataFormComponent } from './activity-data-form/activity-data-form.component';
import { CoherenceBadgeComponent } from '../../@theme/components/coherence-badge/coherence-badge.component';

@NgModule({
  declarations: [
    TerritoriesComponent,
    SectorsComponent,
    TechnologiesComponent,
    FluxComponent,
    CampaignsComponent,
    ActivityDataFormComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ReferentialsRoutingModule,
    NbCardModule,
    NbSelectModule,
    NbIconModule,
    NbButtonModule,
    NbBadgeModule,
    NbInputModule,
    NbSpinnerModule,
    NbAlertModule,
    NbCheckboxModule,
    NbTooltipModule,
    NbTabsetModule,
    CoherenceBadgeComponent,
  ],
})
export class ReferentialsModule {}
