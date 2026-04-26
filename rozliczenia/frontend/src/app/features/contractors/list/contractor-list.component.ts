import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ContractorService, ContractorResponse } from '../services/contractor.service';

@Component({
  selector: 'app-contractor-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    MatTableModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <mat-card class="add-card">
      <mat-card-header>
        <mat-card-title>Dodaj kontrahenta</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <div class="add-form">
          <mat-form-field appearance="outline" class="name-field">
            <mat-label>Nazwa kontrahenta</mat-label>
            <input
              matInput
              [formControl]="nameControl"
              (keydown.enter)="addContractor()"
              aria-label="Nazwa kontrahenta"
            />
            @if (nameControl.hasError('required')) {
              <mat-error>Nazwa jest wymagana</mat-error>
            }
            @if (nameControl.hasError('minlength')) {
              <mat-error>Nazwa musi mieć co najmniej 2 znaki</mat-error>
            }
          </mat-form-field>
          <button
            mat-raised-button
            color="primary"
            type="button"
            (click)="addContractor()"
            [disabled]="saving()"
            aria-label="Dodaj kontrahenta"
          >
            Dodaj
          </button>
        </div>
      </mat-card-content>
    </mat-card>

    @if (loading()) {
      <div class="loading-container" role="status" aria-live="polite">
        <mat-spinner diameter="48" />
        <span>Ładowanie kontrahentów…</span>
      </div>
    } @else if (error()) {
      <div class="error-banner" role="alert">
        <p>{{ error() }}</p>
      </div>
    } @else {
      <mat-card>
        <mat-card-content>
          @if (contractors().length === 0) {
            <p class="empty-state">Brak kontrahentów</p>
          } @else {
            <table
              mat-table
              [dataSource]="contractors()"
              class="full-width"
              aria-label="Lista kontrahentów"
            >
              <ng-container matColumnDef="id">
                <th mat-header-cell *matHeaderCellDef>ID</th>
                <td mat-cell *matCellDef="let row">{{ row.id }}</td>
              </ng-container>

              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Nazwa</th>
                <td mat-cell *matCellDef="let row">{{ row.name }}</td>
              </ng-container>

              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef>Data dodania</th>
                <td mat-cell *matCellDef="let row">
                  {{ row.createdAt | date: 'dd.MM.yyyy' }}
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
            </table>
          }
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: [
    `
      .add-card {
        margin-bottom: 24px;
      }

      .add-form {
        display: flex;
        align-items: flex-start;
        gap: 16px;
        padding-top: 8px;
      }

      .name-field {
        flex: 1;
        max-width: 400px;
      }

      .full-width {
        width: 100%;
      }

      .loading-container {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 32px;
        justify-content: center;
      }

      .error-banner {
        background-color: #ffebee;
        border: 1px solid #ef9a9a;
        border-radius: 4px;
        padding: 16px;
        color: #c62828;
      }

      .empty-state {
        text-align: center;
        color: #757575;
        padding: 32px;
      }
    `,
  ],
})
export class ContractorListComponent implements OnInit {
  private readonly contractorService = inject(ContractorService);
  private readonly snackBar = inject(MatSnackBar);

  readonly displayedColumns = ['id', 'name', 'createdAt'];
  readonly contractors = signal<ContractorResponse[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly nameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(2)],
  });

  ngOnInit(): void {
    this.loadContractors();
  }

  loadContractors(): void {
    this.loading.set(true);
    this.error.set(null);
    this.contractorService.getAll().subscribe({
      next: (list) => {
        this.contractors.set(list ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(
          err?.error?.detail ?? err?.message ?? 'Błąd ładowania kontrahentów.'
        );
        this.loading.set(false);
      },
    });
  }

  addContractor(): void {
    if (this.nameControl.invalid) {
      this.nameControl.markAsTouched();
      return;
    }

    this.saving.set(true);
    this.contractorService.create(this.nameControl.value).subscribe({
      next: () => {
        this.nameControl.reset();
        this.saving.set(false);
        this.snackBar.open('Kontrahent dodany', 'Zamknij', { duration: 3000 });
        this.contractorService.getAll().subscribe({
          next: (list) => {
            this.contractors.set(list ?? []);
          },
        });
      },
      error: (err) => {
        this.saving.set(false);
        const msg =
          err?.error?.detail ?? err?.message ?? 'Nie udało się dodać kontrahenta.';
        this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
      },
    });
  }
}
