import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs/operators';

const ROUTE_TITLES: Record<string, string> = {
  '/statements': 'Wyciągi bankowe',
  '/contractors': 'Kontrahenci',
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
  ],
  template: `
    <mat-sidenav-container class="sidenav-container" fullscreen>
      <mat-sidenav class="sidenav" mode="side" opened>
        <mat-toolbar class="sidenav-toolbar">
          <span>Rozliczenia</span>
        </mat-toolbar>
        <mat-nav-list>
          <a
            mat-list-item
            routerLink="/statements"
            routerLinkActive="active-link"
            ariaCurrentWhenActive="page"
            aria-label="Przejdź do wyciągów bankowych"
          >
            <mat-icon matListItemIcon>receipt_long</mat-icon>
            <span matListItemTitle>Wyciągi bankowe</span>
          </a>
          <a
            mat-list-item
            routerLink="/contractors"
            routerLinkActive="active-link"
            ariaCurrentWhenActive="page"
            aria-label="Przejdź do kontrahentów"
          >
            <mat-icon matListItemIcon>people</mat-icon>
            <span matListItemTitle>Kontrahenci</span>
          </a>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar color="primary" role="banner">
          <span>{{ pageTitle() }}</span>
        </mat-toolbar>
        <div class="content-area">
          <router-outlet />
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [
    `
      .sidenav-container {
        height: 100%;
      }

      .sidenav {
        width: 240px;
        background-color: #ffffff;
        border-right: 1px solid #e0e0e0;
      }

      .sidenav-toolbar {
        background-color: #00695c;
        color: #ffffff;
        font-size: 1.1rem;
        font-weight: 600;
      }

      .active-link {
        background-color: rgba(0, 150, 136, 0.12) !important;
        color: #009688 !important;

        mat-icon {
          color: #009688;
        }
      }

      mat-toolbar[color='primary'] {
        position: sticky;
        top: 0;
        z-index: 10;
      }
    `,
  ],
})
export class AppComponent {
  private readonly router = inject(Router);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  readonly pageTitle = computed(() => {
    const url = this.currentUrl();
    const base = '/' + (url.split('/')[1] ?? '');
    return ROUTE_TITLES[base] ?? 'Rozliczenia';
  });
}
