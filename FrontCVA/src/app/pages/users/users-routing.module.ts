import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { UsersComponent } from './users.component';
import { RoleGuard } from '../../@core/guards/role.guard';

const routes: Routes = [
  {
    path: '',
    component: UsersComponent,
    canActivate: [RoleGuard],
    data: { roles: ['SUPERADMIN', 'PFN'] },
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UsersRoutingModule {}
