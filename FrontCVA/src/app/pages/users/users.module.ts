import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  NbCardModule,
  NbButtonModule,
  NbSpinnerModule,
  NbTooltipModule,
  NbInputModule,
  NbIconModule,
} from '@nebular/theme';

import { UsersRoutingModule } from './users-routing.module';
import { UsersComponent } from './users.component';
import { PipesModule } from '../../@core/pipes/pipes.module';

@NgModule({
  declarations: [UsersComponent],
  imports: [
    CommonModule,
    FormsModule,
    UsersRoutingModule,
    NbCardModule,
    NbButtonModule,
    NbSpinnerModule,
    NbTooltipModule,
    NbInputModule,
    NbIconModule,
    PipesModule,
  ],
})
export class UsersModule {}
