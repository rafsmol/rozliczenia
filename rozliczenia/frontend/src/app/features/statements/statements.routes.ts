import { Routes } from '@angular/router';

export const STATEMENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./list/statement-list.component').then(
        (m) => m.StatementListComponent
      ),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./form/statement-form.component').then(
        (m) => m.StatementFormComponent
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./detail/statement-detail.component').then(
        (m) => m.StatementDetailComponent
      ),
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./form/statement-form.component').then(
        (m) => m.StatementFormComponent
      ),
  },
];
