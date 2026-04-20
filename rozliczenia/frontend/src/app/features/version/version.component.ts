import { Component, OnInit, inject, signal } from '@angular/core';
import { VersionService } from './version.service';

@Component({
  selector: 'app-version',
  standalone: true,
  template: `
    @if (loading()) {
      <p class="status" aria-live="polite" aria-busy="true">Ładowanie...</p>
    } @else if (error()) {
      <div class="error" role="alert" aria-live="assertive">
        <p class="error__title">Nie można pobrać wersji aplikacji</p>
        <p class="error__detail">{{ error() }}</p>
      </div>
    } @else {
      <h1 class="version-heading">Rozliczenia &mdash; wersja {{ version() }}</h1>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        text-align: center;
        padding: 2rem;
      }

      .version-heading {
        font-size: 1.75rem;
        font-weight: 600;
        color: #1a1a1a;
        margin: 0;
      }

      .status {
        color: #555;
        font-size: 1rem;
      }

      .error {
        background-color: #fff0f0;
        border: 1px solid #f5c6c6;
        border-radius: 6px;
        padding: 1.25rem 1.5rem;
        max-width: 480px;
        text-align: left;
      }

      .error__title {
        margin: 0 0 0.5rem;
        font-weight: 600;
        color: #c0392b;
      }

      .error__detail {
        margin: 0;
        color: #555;
        font-size: 0.9rem;
      }
    `,
  ],
})
export class VersionComponent implements OnInit {
  private readonly versionService = inject(VersionService);

  readonly version = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal<boolean>(true);

  ngOnInit(): void {
    this.versionService.getVersion().subscribe({
      next: (response) => {
        this.version.set(response.version);
        this.loading.set(false);
      },
      error: (err) => {
        const detail =
          err?.error?.detail ?? err?.message ?? 'Nieznany błąd serwera.';
        this.error.set(detail);
        this.loading.set(false);
      },
    });
  }
}
