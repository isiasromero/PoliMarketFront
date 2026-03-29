import { Routes } from '@angular/router';
import { VentasComponent } from './components/ventas/ventas.component';
import { AdminComponent } from './components/admin/admin.component';
import { BodegaComponent } from './components/bodega/bodega.component';
import { ProveedoresComponent } from './components/proveedores/proveedores.component';
import { EntregasComponent } from './components/entregas/entregas.component';
import { TareasComponent } from './components/tareas/tareas.component';

export const routes: Routes = [
  { path: '', redirectTo: '/ventas', pathMatch: 'full' },
  { path: 'admin', component: AdminComponent },
  { path: 'ventas', component: VentasComponent },
  { path: 'bodega', component: BodegaComponent },
  { path: 'proveedores', component: ProveedoresComponent },
  { path: 'entregas', component: EntregasComponent },
  { path: 'tareas', component: TareasComponent }
];
