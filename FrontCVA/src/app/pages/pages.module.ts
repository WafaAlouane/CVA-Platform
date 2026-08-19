import { NgModule } from '@angular/core';
import {
  NbMenuModule,
  NbCardModule,
  NbBadgeModule,
  NbInputModule,
  NbButtonModule,
  NbIconModule,
  NbUserModule,
  NbAccordionModule,
  NbSpinnerModule,
} from '@nebular/theme';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ThemeModule } from '../@theme/theme.module';
import { PagesComponent } from './pages.component';
import { DashboardModule } from './dashboard/dashboard.module';
// import { ECommerceModule } from './e-commerce/e-commerce.module';
import { PagesRoutingModule } from './pages-routing.module';
import { MiscellaneousModule } from './miscellaneous/miscellaneous.module';
import { ProfileComponent } from './profile/profile.component';
import { PipesModule } from '../@core/pipes/pipes.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    PagesRoutingModule,
    ThemeModule,
    NbMenuModule,
    NbCardModule,
    NbBadgeModule,
    NbInputModule,
    NbButtonModule,
    NbIconModule,
    NbUserModule,
    NbAccordionModule,
    NbSpinnerModule,
    DashboardModule,
    // ECommerceModule,
    MiscellaneousModule,
    PipesModule,
  ],
  declarations: [
    PagesComponent,
    ProfileComponent,
  ],
})
export class PagesModule {
}
