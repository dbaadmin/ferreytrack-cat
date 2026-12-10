import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { Layout } from './layout/layout';
import { LayoutPagina } from './layout-pagina/layout-pagina';
import { ApkDetalle } from './pages/apk-detalle/apk-detalle';
import { Estudiantes } from './pages/estudiantes/estudiantes';
import { Home } from './pages/home/home';
import { Login } from './pages/login/login';
import { Presentacion } from './pages/presentacion/presentacion';
import { Tienda } from './pages/tienda/tienda';

export const routes: Routes = [
  {
    path: '',
    component: LayoutPagina,
    children: [
      { path: '', component: Presentacion, title: 'Bienvenida | FerreyTrack CAT' },
      { path: 'login', component: Login, title: 'Acceso Docente | FerreyTrack CAT' },
    ],
  },
  {
    path: 'panel',
    component: Layout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', component: Home, title: 'Resumen General | FerreyTrack CAT' },
      { path: 'apks', component: Tienda, title: 'Mis APKs | FerreyTrack CAT' },
      { path: 'apks/:id', component: ApkDetalle, title: 'Detalle de APK | FerreyTrack CAT' },
      { path: 'estudiantes', component: Estudiantes, title: 'Estudiantes | FerreyTrack CAT' },
    ],
  },
  { path: '**', redirectTo: '' },
];
