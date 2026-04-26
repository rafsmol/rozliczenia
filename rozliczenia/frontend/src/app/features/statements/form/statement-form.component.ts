import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  Input,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  StatementService,
  BankStatementResponse,
} from '../services/statement.service';
import { toIsoDateString, parseLocalDate } from '../../../shared/utils/date.utils';
import { EMPTY, Observable, Subject, catchError, debounceTime, distinctUntilChanged, switchMap, takeUntil } from 'rxjs';

/** Walidacja formatu IBAN — sprawdza tylko format, Modulo-97 po stronie backendu */
function ibanFormatValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = (control.value ?? '').replace(/\s/g, '').toUpperCase();
  if (!value) return null;
  // IBAN: 2 litery country code + 2 cyfry check digits + do 30 znaków alfanumerycznych
  const ibanRegex = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{1,30}$/;
  return ibanRegex.test(value) ? null : { ibanFormat: true };
}

@Component({
  selector: 'app-statement-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>{{ isEdit() ? 'Edytuj wyciąg' : 'Nowy wyciąg' }}</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        @if (loadingData()) {
          <div class="loading-container" role="status">
            <mat-spinner diameter="36" />
            <span>Ładowanie danych…</span>
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="save()" class="statement-form">
            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Data wyciągu</mat-label>
                <input
                  matInput
                  [matDatepicker]="picker"
                  formControlName="statementDate"
                  aria-label="Data wyciągu"
                />
                <mat-datepicker-toggle matIconSuffix [for]="picker" />
                <mat-datepicker #picker />
                @if (form.controls.statementDate.hasError('required') && form.controls.statementDate.touched) {
                  <mat-error>Data wyciągu jest wymagana</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Numer wyciągu</mat-label>
                <input
                  matInput
                  formControlName="statementNumber"
                  aria-label="Numer wyciągu"
                />
                @if (form.controls.statementNumber.hasError('required') && form.controls.statementNumber.touched) {
                  <mat-error>Numer wyciągu jest wymagany</mat-error>
                }
              </mat-form-field>
            </div>

            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Waluta</mat-label>
                <input
                  matInput
                  formControlName="currency"
                  maxlength="3"
                  placeholder="PLN"
                  aria-label="Waluta (3-literowy kod ISO)"
                />
                @if (form.controls.currency.hasError('required') && form.controls.currency.touched) {
                  <mat-error>Waluta jest wymagana</mat-error>
                }
                @if (form.controls.currency.hasError('pattern') && form.controls.currency.touched) {
                  <mat-error>Podaj 3-literowy kod waluty (np. PLN)</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline" class="iban-field">
                <mat-label>IBAN</mat-label>
                <input
                  matInput
                  formControlName="iban"
                  aria-label="Numer IBAN"
                />
                @if (form.controls.iban.hasError('required') && form.controls.iban.touched) {
                  <mat-error>IBAN jest wymagany</mat-error>
                }
                @if (form.controls.iban.hasError('ibanFormat') && form.controls.iban.touched) {
                  <mat-error>Niepoprawny format IBAN</mat-error>
                }
              </mat-form-field>
            </div>

            @if (!isEdit() && hasPendingStatement()) {
              <div class="pending-warning" role="alert">
                Dla tego konta istnieje niezatwierdzony wyciąg. Zatwierdź go przed wprowadzeniem nowego.
              </div>
            }

            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Saldo początkowe</mat-label>
                <input
                  matInput
                  type="number"
                  formControlName="balanceOpening"
                  aria-label="Saldo początkowe"
                />
                @if (form.controls.balanceOpening.hasError('required') && form.controls.balanceOpening.touched) {
                  <mat-error>Saldo początkowe jest wymagane</mat-error>
                }
              </mat-form-field>
            </div>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Uwagi</mat-label>
              <textarea
                matInput
                formControlName="notes"
                rows="3"
                aria-label="Uwagi"
              ></textarea>
            </mat-form-field>

            <div class="form-actions">
              <button
                mat-button
                type="button"
                (click)="cancel()"
                [disabled]="saving()"
              >
                Anuluj
              </button>
              <button
                mat-raised-button
                color="primary"
                type="submit"
                [disabled]="saving() || (!isEdit() && hasPendingStatement())"
                [attr.aria-label]="isEdit() ? 'Zapisz zmiany' : 'Utwórz wyciąg'"
              >
                @if (saving()) {
                  <mat-spinner diameter="20" />
                } @else {
                  {{ isEdit() ? 'Zapisz' : 'Utwórz' }}
                }
              </button>
            </div>
          </form>
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: [
    `
      .statement-form {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
      }

      .form-row {
        display: flex;
        gap: 16px;
        flex-wrap: wrap;
      }

      .form-row mat-form-field {
        flex: 1;
        min-width: 200px;
      }

      .iban-field {
        flex: 2;
        min-width: 300px;
      }

      .full-width {
        width: 100%;
      }

      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 12px;
        margin-top: 16px;
      }

      .pending-warning {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 16px;
        border-radius: 4px;
        background-color: #fff3e0;
        color: #e65100;
        font-size: 14px;
      }

      .loading-container {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 24px;
        justify-content: center;
      }
    `,
  ],
})
export class StatementFormComponent implements OnInit, OnDestroy {
  private readonly statementService = inject(StatementService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroy$ = new Subject<void>();

  @Input() id?: string;

  readonly isEdit = signal(false);
  readonly saving = signal(false);
  readonly loadingData = signal(false);
  readonly hasPendingStatement = signal(false);

  readonly form = new FormGroup({
    statementDate: new FormControl<Date | null>(new Date(), Validators.required),
    statementNumber: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    currency: new FormControl('PLN', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z]{3}$/)],
    }),
    iban: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, ibanFormatValidator],
    }),
    balanceOpening: new FormControl<number | null>(null, Validators.required),
    notes: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    if (this.id && this.id !== 'new') {
      this.isEdit.set(true);
      this.loadExisting(Number(this.id));
    } else {
      this.setupIbanSuggestion();
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupIbanSuggestion(): void {
    this.form.controls.iban.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      switchMap((iban) => {
        const normalized = iban.replace(/\s/g, '').toUpperCase();
        if (!this.form.controls.iban.valid || !normalized) {
          this.hasPendingStatement.set(false);
          return EMPTY;
        }
        return this.statementService.getIbanStatus(normalized).pipe(catchError(() => EMPTY));
      }),
      takeUntil(this.destroy$),
    ).subscribe({
      next: ({ suggestedOpeningBalance, hasPendingStatement }) => {
        this.hasPendingStatement.set(hasPendingStatement);
        if (!hasPendingStatement && this.form.controls.balanceOpening.pristine) {
          this.form.controls.balanceOpening.setValue(suggestedOpeningBalance);
        }
      },
    });
  }

  private loadExisting(id: number): void {
    this.loadingData.set(true);
    this.statementService.getById(id).subscribe({
      next: (statement) => {
        this.form.patchValue({
          statementDate: parseLocalDate(statement.statementDate),
          statementNumber: statement.statementNumber,
          currency: statement.currency,
          iban: statement.iban,
          balanceOpening: statement.balanceOpening,
          notes: statement.notes ?? '',
        });
        this.loadingData.set(false);
      },
      error: (err) => {
        this.loadingData.set(false);
        const msg = err?.error?.detail ?? err?.message ?? 'Nie można załadować wyciągu.';
        this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
        this.router.navigate(['/statements']);
      },
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.value;
    const body = {
      statementDate: toIsoDateString(v.statementDate!),
      statementNumber: v.statementNumber!,
      currency: v.currency!.toUpperCase(),
      iban: (v.iban ?? '').replace(/\s/g, '').toUpperCase(),
      balanceOpening: v.balanceOpening!,
      notes: v.notes || undefined,
    };

    this.saving.set(true);
    const request$: Observable<BankStatementResponse> = this.isEdit()
      ? this.statementService.update(Number(this.id), body)
      : this.statementService.create(body);

    request$.subscribe({
      next: (result) => {
        this.saving.set(false);
        this.snackBar.open(
          this.isEdit() ? 'Wyciąg zaktualizowany' : 'Wyciąg utworzony',
          'Zamknij',
          { duration: 3000 }
        );
        this.router.navigate(['/statements', result.id]);
      },
      error: (err) => {
        this.saving.set(false);
        const msg = err?.error?.detail ?? err?.message ?? 'Nie udało się zapisać wyciągu.';
        this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
      },
    });
  }

  cancel(): void {
    if (this.isEdit()) {
      this.router.navigate(['/statements', this.id]);
    } else {
      this.router.navigate(['/statements']);
    }
  }
}
