import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import {
  StatementService,
  BankStatementSummaryResponse,
  StatementStatus,
} from '../services/statement.service';
import { toIsoDateString } from '../../../shared/utils/date.utils';

const STATUS_LABELS: Record<StatementStatus, string> = {
  W: 'Wprowadzony',
  Z: 'Zatwierdzony',
  X: 'Anulowany',
};

@Component({
  selector: 'app-statement-list',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    CurrencyPipe,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatChipsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCardModule,
  ],
  template: `
    <div class="toolbar-row">
      <h2 class="section-title">Wyciągi bankowe</h2>
      <button
        mat-raised-button
        color="primary"
        (click)="goToCreate()"
        aria-label="Dodaj nowy wyciąg bankowy"
      >
        <mat-icon>add</mat-icon>
        Dodaj wyciąg
      </button>
    </div>

    <mat-card class="filters-card">
      <mat-card-content>
        <form [formGroup]="filterForm" class="filter-form">
          <mat-form-field appearance="outline">
            <mat-label>IBAN</mat-label>
            <input matInput formControlName="iban" placeholder="PL61…" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Numer wyciągu</mat-label>
            <input matInput formControlName="statementNumber" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Data od</mat-label>
            <input
              matInput
              [matDatepicker]="pickerFrom"
              formControlName="statementDateFrom"
            />
            <mat-datepicker-toggle matIconSuffix [for]="pickerFrom" />
            <mat-datepicker #pickerFrom />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Data do</mat-label>
            <input
              matInput
              [matDatepicker]="pickerTo"
              formControlName="statementDateTo"
            />
            <mat-datepicker-toggle matIconSuffix [for]="pickerTo" />
            <mat-datepicker #pickerTo />
          </mat-form-field>

          <button
            mat-button
            type="button"
            (click)="clearFilters()"
            aria-label="Wyczyść filtry"
          >
            <mat-icon>clear</mat-icon>
            Wyczyść
          </button>
        </form>
      </mat-card-content>
    </mat-card>

    @if (loading()) {
      <div class="loading-container" role="status" aria-live="polite">
        <mat-spinner diameter="48" />
        <span>Ładowanie wyciągów…</span>
      </div>
    } @else if (error()) {
      <div class="error-banner" role="alert">
        <p>{{ error() }}</p>
      </div>
    } @else if (statements().length === 0) {
      <mat-card>
        <mat-card-content>
          <p class="empty-state" aria-live="polite">Brak wyciągów</p>
        </mat-card-content>
      </mat-card>
    } @else {
      <mat-card>
        <mat-card-content>
          <table
            mat-table
            [dataSource]="statements()"
            class="full-width clickable-table"
            aria-label="Lista wyciągów bankowych"
          >
            <ng-container matColumnDef="statementNumber">
              <th mat-header-cell *matHeaderCellDef>Numer wyciągu</th>
              <td mat-cell *matCellDef="let row">{{ row.statementNumber }}</td>
            </ng-container>

            <ng-container matColumnDef="statementDate">
              <th mat-header-cell *matHeaderCellDef>Data</th>
              <td mat-cell *matCellDef="let row">
                {{ row.statementDate | date: 'dd.MM.yyyy' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="iban">
              <th mat-header-cell *matHeaderCellDef>IBAN</th>
              <td mat-cell *matCellDef="let row">{{ row.iban }}</td>
            </ng-container>

            <ng-container matColumnDef="currency">
              <th mat-header-cell *matHeaderCellDef>Waluta</th>
              <td mat-cell *matCellDef="let row">{{ row.currency }}</td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let row">
                <mat-chip
                  [class]="'mat-chip-status-' + row.status"
                  [attr.aria-label]="'Status: ' + statusLabel(row.status)"
                  disableRipple
                >
                  {{ statusLabel(row.status) }}
                </mat-chip>
              </td>
            </ng-container>

            <ng-container matColumnDef="depositTotal">
              <th mat-header-cell *matHeaderCellDef>Wpłaty</th>
              <td mat-cell *matCellDef="let row">
                {{ row.depositTotal | currency: row.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="withdrawalTotal">
              <th mat-header-cell *matHeaderCellDef>Wypłaty</th>
              <td mat-cell *matCellDef="let row">
                {{ row.withdrawalTotal | currency: row.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="itemCount">
              <th mat-header-cell *matHeaderCellDef>Pozycje</th>
              <td mat-cell *matCellDef="let row">{{ row.itemCount }}</td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr
              mat-row
              *matRowDef="let row; columns: displayedColumns"
              (click)="goToDetail(row.id)"
              tabindex="0"
              (keydown.enter)="goToDetail(row.id)"
              [attr.aria-label]="'Wyciąg ' + row.statementNumber"
            ></tr>
          </table>

          <mat-paginator
            [length]="totalElements()"
            [pageSize]="pageSize"
            [pageSizeOptions]="[10, 20, 50]"
            [pageIndex]="currentPage()"
            (page)="onPageChange($event)"
            aria-label="Paginacja wyciągów"
          />
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: [
    `
      .toolbar-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
      }

      .section-title {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 500;
      }

      .filters-card {
        margin-bottom: 16px;
      }

      .filter-form {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        align-items: flex-start;
        padding-top: 8px;
      }

      .filter-form mat-form-field {
        flex: 1;
        min-width: 160px;
        max-width: 240px;
      }

      .full-width {
        width: 100%;
      }

      .clickable-table tr.mat-mdc-row {
        cursor: pointer;
      }

      .clickable-table tr.mat-mdc-row:hover {
        background-color: rgba(0, 150, 136, 0.06);
      }

      .clickable-table tr.mat-mdc-row:focus {
        outline: 2px solid #009688;
        outline-offset: -2px;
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
export class StatementListComponent implements OnInit, OnDestroy {
  private readonly statementService = inject(StatementService);
  private readonly router = inject(Router);
  private readonly destroy$ = new Subject<void>();

  readonly displayedColumns = [
    'statementNumber',
    'statementDate',
    'iban',
    'currency',
    'status',
    'depositTotal',
    'withdrawalTotal',
    'itemCount',
  ];

  readonly statements = signal<BankStatementSummaryResponse[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly totalElements = signal(0);
  readonly currentPage = signal(0);
  readonly pageSize = 20;

  readonly filterForm = new FormGroup({
    iban: new FormControl(''),
    statementNumber: new FormControl(''),
    statementDateFrom: new FormControl<Date | null>(null),
    statementDateTo: new FormControl<Date | null>(null),
  });

  ngOnInit(): void {
    // Text fields: debounce 300ms
    this.filterForm.controls.iban.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => this.resetAndLoad());

    this.filterForm.controls.statementNumber.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(() => this.resetAndLoad());

    // Date fields: immediate
    this.filterForm.controls.statementDateFrom.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.resetAndLoad());

    this.filterForm.controls.statementDateTo.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.resetAndLoad());

    this.loadStatements();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private resetAndLoad(): void {
    this.currentPage.set(0);
    this.loadStatements();
  }

  loadStatements(): void {
    this.loading.set(true);
    this.error.set(null);

    const formValue = this.filterForm.value;

    this.statementService
      .getAll({
        page: this.currentPage(),
        size: this.pageSize,
        iban: formValue.iban ?? undefined,
        statementNumber: formValue.statementNumber ?? undefined,
        statementDateFrom: formValue.statementDateFrom
          ? toIsoDateString(formValue.statementDateFrom)
          : undefined,
        statementDateTo: formValue.statementDateTo
          ? toIsoDateString(formValue.statementDateTo)
          : undefined,
      })
      .subscribe({
        next: (page) => {
          this.statements.set(page.content);
          this.totalElements.set(page.totalElements);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(
            err?.error?.detail ?? err?.message ?? 'Błąd ładowania wyciągów.'
          );
          this.loading.set(false);
        },
      });
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex);
    this.loadStatements();
  }

  goToDetail(id: number): void {
    this.router.navigate(['/statements', id]);
  }

  goToCreate(): void {
    this.router.navigate(['/statements', 'new']);
  }

  clearFilters(): void {
    this.filterForm.reset();
  }

  statusLabel(status: StatementStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

}
