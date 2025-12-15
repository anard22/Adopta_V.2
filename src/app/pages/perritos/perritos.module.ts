import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { PerritosPageRoutingModule } from './perritos-routing.module';

import { PerritosPage } from './perritos.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    PerritosPageRoutingModule
  ],
  declarations: [PerritosPage]
})
export class PerritosPageModule {}
