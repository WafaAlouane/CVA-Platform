import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NewsCarbonePageComponent } from './news-carbone-page.component';

const routes: Routes = [{
  path: '',
  component: NewsCarbonePageComponent,
}];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class NewsCarbonePageRoutingModule {}
