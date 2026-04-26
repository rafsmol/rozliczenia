import { Routes } from '@angular/router';

export const APP_ROUTES: Routes = [
  { path: '', redirectTo: 'statements', pathMatch: 'full' },
  {
    path: 'statements',
    loadChildren: () =>
      import('./features/statements/statements.routes').then(
        (m) => m.STATEMENTS_ROUTES
      ),
  },
  {
    path: 'contractors',
    loadChildren: () =>
      import('./features/contractors/contractors.routes').then(
        (m) => m.CONTRACTORS_ROUTES
      ),
  },
];
