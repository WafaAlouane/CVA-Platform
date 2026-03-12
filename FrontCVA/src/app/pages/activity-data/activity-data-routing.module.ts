import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { UnifiedActivityComponent } from './unified-activity/unified-activity.component';

const routes: Routes = [
  {
    path: '',
    component: UnifiedActivityComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ActivityDataRoutingModule {}
