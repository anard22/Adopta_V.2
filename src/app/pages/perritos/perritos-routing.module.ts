import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { PerritosPage } from './perritos.page';

const routes: Routes = [
  {
    path: '',
    component: PerritosPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PerritosPageRoutingModule {}
