import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NbCardModule, NbIconModule } from '@nebular/theme';
import { DashboardComponent } from './dashboard.component';

@NgModule({
  declarations: [
    DashboardComponent,
  ],
  imports: [
    CommonModule,
    NbCardModule,
    NbIconModule,
  ],
  exports: [
    DashboardComponent,
  ],
})
export class DashboardCvaModule {}
