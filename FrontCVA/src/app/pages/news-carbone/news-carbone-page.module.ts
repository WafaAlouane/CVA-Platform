import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbButtonModule, NbCardModule, NbIconModule, NbTooltipModule } from '@nebular/theme';

import { NewsCarbonePageRoutingModule } from './news-carbone-page-routing.module';
import { NewsCarbonePageComponent } from './news-carbone-page.component';

@NgModule({
  declarations: [NewsCarbonePageComponent],
  imports: [
    CommonModule,
    NewsCarbonePageRoutingModule,
    NbCardModule,
    NbButtonModule,
    NbIconModule,
    NbTooltipModule,
  ],
})
export class NewsCarbonePageModule {}
