import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { 
  NbCardModule, 
  NbInputModule, 
  NbButtonModule, 
  NbAlertModule, 
  NbIconModule,
  NbCheckboxModule,
  NbLayoutModule,
  NbSpinnerModule
} from '@nebular/theme';

import { AuthRoutingModule } from './auth-routing.module';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';

@NgModule({
  declarations: [
    LoginComponent,
    RegisterComponent,
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    AuthRoutingModule,
    NbCardModule,
    NbInputModule,
    NbButtonModule,
    NbAlertModule,
    NbIconModule,
    NbCheckboxModule,
    NbLayoutModule,
    NbSpinnerModule,
  ],
})
export class AuthModule {}
