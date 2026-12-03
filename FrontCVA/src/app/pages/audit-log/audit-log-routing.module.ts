import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuditLogComponent } from './audit-log.component';
import { RoleGuard } from '../../@core/guards/role.guard';

const routes: Routes = [{
  path: '',
  component: AuditLogComponent,
  canActivate: [RoleGuard],
  data: { roles: ['SUPERADMIN', 'PFN'] },
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AuditLogRoutingModule {}
