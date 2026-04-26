import { Routes } from '@angular/router';

export const CONTRACTORS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./list/contractor-list.component').then(
        (m) => m.ContractorListComponent
      ),
  },
];
