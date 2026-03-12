import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  NbCardModule,
  NbButtonModule,
  NbIconModule,
  NbInputModule,
  NbSelectModule,
  NbSpinnerModule,
  NbAlertModule,
  NbTabsetModule,
  NbTooltipModule,
  NbBadgeModule,
  NbAccordionModule,
} from '@nebular/theme';

import { ActivityDataRoutingModule } from './activity-data-routing.module';
import { UnifiedActivityComponent } from './unified-activity/unified-activity.component';

@NgModule({
  declarations: [
    UnifiedActivityComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ActivityDataRoutingModule,
    NbCardModule,
    NbButtonModule,
    NbIconModule,
    NbInputModule,
    NbSelectModule,
    NbSpinnerModule,
    NbAlertModule,
    NbTabsetModule,
    NbTooltipModule,
    NbBadgeModule,
    NbAccordionModule,
  ],
})
export class ActivityDataModule {}
