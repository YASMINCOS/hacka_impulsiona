import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
  },
  {
    path: 'pacientes',
    loadComponent: () =>
      import('./features/patient-list/patient-list.component').then(m => m.PatientListComponent),
  },
  {
    path: 'pacientes/:id',
    loadComponent: () =>
      import('./features/patient-detail/patient-detail.component').then(m => m.PatientDetailComponent),
  },
  {
    path: 'triagem/:id',
    loadComponent: () =>
      import('./features/triage/triage-form.component').then(m => m.TriageFormComponent),
  },
  {
    path: 'pulseiras',
    loadComponent: () =>
      import('./features/pulseiras/pulseira-list.component').then(m => m.PulseiraListComponent),
  },
  {
    path: 'usuarios',
    loadComponent: () =>
      import('./features/usuarios/usuario-list.component').then(m => m.UsuarioListComponent),
  },
  { path: '**', redirectTo: 'dashboard' },
];
