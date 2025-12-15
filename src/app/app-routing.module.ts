import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./login/login.module').then( m => m.LoginPageModule)
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'adopciones',
    loadChildren: () => import('./pages/adopciones/adopciones.module').then( m => m.AdopcionesPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'cuidados',
    loadChildren: () => import('./pages/cuidados/cuidados.module').then( m => m.CuidadosPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'veterinarios',
    loadChildren: () => import('./pages/veterinarios/veterinarios.module').then( m => m.VeterinariosPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'eventos',
    loadChildren: () => import('./pages/eventos/eventos.module').then( m => m.EventosPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'perritos',
    loadChildren: () => import('./pages/perritos/perritos.module').then( m => m.PerritosPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'gatitos',
    loadChildren: () => import('./pages/gatitos/gatitos.module').then( m => m.GatitosPageModule),
    canActivate: [AuthGuard]
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
