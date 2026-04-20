import { Component } from '@angular/core';
import { VersionComponent } from './features/version/version.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [VersionComponent],
  template: `
    <main>
      <app-version />
    </main>
  `,
  styles: [
    `
      main {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    `,
  ],
})
export class AppComponent {}
