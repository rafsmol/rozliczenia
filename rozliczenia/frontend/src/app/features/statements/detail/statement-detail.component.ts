import {
  Component,
  OnInit,
  inject,
  signal,
  computed,
  Input,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DatePipe, CurrencyPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import {
  StatementService,
  BankStatementResponse,
  StatementItemResponse,
  StatementStatus,
  ItemType,
} from '../services/statement.service';
import { ContractorService, ContractorResponse } from '../../contractors/services/contractor.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { toIsoDateString } from '../../../shared/utils/date.utils';

const STATUS_LABELS: Record<StatementStatus, string> = {
  W: 'Wprowadzony',
  Z: 'Zatwierdzony',
  X: 'Anulowany',
};

const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  W: 'Wpłata',
  Y: 'Wypłata',
};

interface EditableItem extends Omit<StatementItemResponse, 'id' | 'contractorId'> {
  id: number | null;
  contractorId: number | null;
  isEditing?: boolean;
  isNew?: boolean;
}

@Component({
  selector: 'app-statement-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    CurrencyPipe,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDialogModule,
  ],
  template: `
    @if (loading()) {
      <div class="loading-container" role="status" aria-live="polite">
        <mat-spinner diameter="48" />
        <span>Ładowanie wyciągu…</span>
      </div>
    } @else if (error()) {
      <div class="error-banner" role="alert">
        <p>{{ error() }}</p>
        <button mat-button (click)="reload()">Spróbuj ponownie</button>
      </div>
    } @else if (statement()) {
      <!-- Nagłówek wyciągu -->
      <div class="header-row">
        <button mat-button (click)="goBack()" aria-label="Wróć do listy wyciągów">
          <mat-icon>arrow_back</mat-icon>
          Wróć
        </button>
        <div class="header-actions">
          @if (statement()!.status === 'W') {
            <button
              mat-button
              (click)="editStatement()"
              aria-label="Edytuj wyciąg"
            >
              <mat-icon>edit</mat-icon>
              Edytuj
            </button>
            <button
              mat-raised-button
              color="primary"
              (click)="approveStatement()"
              [disabled]="actionInProgress()"
              aria-label="Zatwierdź wyciąg"
            >
              <mat-icon>check_circle</mat-icon>
              Zatwierdź
            </button>
            <button
              mat-raised-button
              color="warn"
              (click)="cancelStatement()"
              [disabled]="actionInProgress()"
              aria-label="Anuluj wyciąg"
            >
              <mat-icon>cancel</mat-icon>
              Anuluj wyciąg
            </button>
          }
        </div>
      </div>

      <mat-card class="summary-card">
        <mat-card-header>
          <mat-card-title>
            {{ statement()!.statementNumber }}
            <mat-chip
              [class]="'mat-chip-status-' + statement()!.status"
              [attr.aria-label]="'Status: ' + statusLabel(statement()!.status)"
              disableRipple
            >
              {{ statusLabel(statement()!.status) }}
            </mat-chip>
          </mat-card-title>
          <mat-card-subtitle>
            {{ statement()!.statementDate | date: 'dd.MM.yyyy' }} &bull;
            {{ statement()!.currency }} &bull;
            {{ statement()!.iban }}
          </mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <div class="summary-grid">
            <div class="summary-item">
              <span class="summary-label">Saldo otwarcia</span>
              <span class="summary-value">
                {{ statement()!.balanceOpening | currency: statement()!.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
              </span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Saldo zamknięcia</span>
              <span class="summary-value">
                {{ statement()!.balanceClosing | currency: statement()!.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
              </span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Suma wpłat</span>
              <span class="summary-value deposit">
                {{ depositTotal() | currency: statement()!.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
              </span>
            </div>
            <div class="summary-item">
              <span class="summary-label">Suma wypłat</span>
              <span class="summary-value withdrawal">
                {{ withdrawalTotal() | currency: statement()!.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
              </span>
            </div>
          </div>
          @if (statement()!.notes) {
            <p class="notes"><strong>Uwagi:</strong> {{ statement()!.notes }}</p>
          }
        </mat-card-content>
      </mat-card>

      <!-- Tabela pozycji -->
      <mat-card>
        <mat-card-header>
          <mat-card-title>
            Pozycje wyciągu ({{ items().length }})
          </mat-card-title>
          @if (statement()!.status === 'W') {
            <div class="card-header-actions">
              <button
                mat-raised-button
                color="primary"
                (click)="addNewItemRow()"
                [disabled]="hasNewRow()"
                aria-label="Dodaj nową pozycję"
              >
                <mat-icon>add</mat-icon>
                Dodaj pozycję
              </button>
            </div>
          }
        </mat-card-header>
        <mat-card-content>
          @if (items().length === 0 && !hasNewRow()) {
            <p class="empty-state">Brak pozycji wyciągu</p>
          } @else {
            <div class="table-wrapper">
              <table
                mat-table
                [dataSource]="items()"
                class="full-width items-table"
                aria-label="Pozycje wyciągu bankowego"
              >
                <ng-container matColumnDef="itemNumber">
                  <th mat-header-cell *matHeaderCellDef>#</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <mat-form-field appearance="outline" class="inline-field-sm">
                        <input matInput type="number" [formControl]="editForm.controls.itemNumber" />
                      </mat-form-field>
                    } @else {
                      {{ row.itemNumber }}
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="type">
                  <th mat-header-cell *matHeaderCellDef>Typ</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <mat-form-field appearance="outline" class="inline-field-sm">
                        <mat-select [formControl]="editForm.controls.type" aria-label="Typ transakcji">
                          <mat-option value="W">Wpłata</mat-option>
                          <mat-option value="Y">Wypłata</mat-option>
                        </mat-select>
                      </mat-form-field>
                    } @else {
                      <mat-chip
                        [class]="row.type === 'W' ? 'mat-chip-status-Z' : 'mat-chip-status-X'"
                        disableRipple
                        [attr.aria-label]="itemTypeLabel(row.type)"
                      >
                        {{ itemTypeLabel(row.type) }}
                      </mat-chip>
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="contractorName">
                  <th mat-header-cell *matHeaderCellDef>Kontrahent</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <mat-form-field appearance="outline" class="inline-field-md">
                        <mat-select [formControl]="editForm.controls.contractorId" aria-label="Kontrahent">
                          @for (c of contractors(); track c.id) {
                            <mat-option [value]="c.id">{{ c.name }}</mat-option>
                          }
                        </mat-select>
                      </mat-form-field>
                    } @else {
                      {{ row.contractorName }}
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="amount">
                  <th mat-header-cell *matHeaderCellDef>Kwota</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <mat-form-field appearance="outline" class="inline-field-sm">
                        <input matInput type="number" [formControl]="editForm.controls.amount" />
                      </mat-form-field>
                    } @else {
                      {{ row.amount | currency: statement()!.currency : 'symbol-narrow' : '1.2-2' : 'pl' }}
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="title">
                  <th mat-header-cell *matHeaderCellDef>Tytuł</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <mat-form-field appearance="outline" class="inline-field-lg">
                        <input matInput [formControl]="editForm.controls.title" />
                      </mat-form-field>
                    } @else {
                      {{ row.title }}
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="transactionDate">
                  <th mat-header-cell *matHeaderCellDef>Data transakcji</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <mat-form-field appearance="outline" class="inline-field-sm">
                        <input matInput [matDatepicker]="pickerTxn" [formControl]="editForm.controls.transactionDate" />
                        <mat-datepicker-toggle matIconSuffix [for]="pickerTxn" />
                        <mat-datepicker #pickerTxn />
                      </mat-form-field>
                    } @else {
                      {{ row.transactionDate | date: 'dd.MM.yyyy' }}
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="bookingDate">
                  <th mat-header-cell *matHeaderCellDef>Data księg.</th>
                  <td mat-cell *matCellDef="let row">
                    {{ row.bookingDate ? (row.bookingDate | date: 'dd.MM.yyyy') : '—' }}
                  </td>
                </ng-container>

                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>Status</th>
                  <td mat-cell *matCellDef="let row">
                    @if (!row.isEditing) {
                      <mat-chip
                        [class]="'mat-chip-status-' + row.status"
                        disableRipple
                        [attr.aria-label]="'Status: ' + statusLabel(row.status)"
                      >
                        {{ statusLabel(row.status) }}
                      </mat-chip>
                    }
                  </td>
                </ng-container>

                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef>Akcje</th>
                  <td mat-cell *matCellDef="let row">
                    @if (row.isEditing) {
                      <button
                        mat-icon-button
                        color="primary"
                        (click)="saveItemRow(row)"
                        [disabled]="savingItem()"
                        aria-label="Zapisz pozycję"
                      >
                        <mat-icon>save</mat-icon>
                      </button>
                      <button
                        mat-icon-button
                        (click)="cancelItemEdit(row)"
                        aria-label="Anuluj edycję pozycji"
                      >
                        <mat-icon>close</mat-icon>
                      </button>
                    } @else if (statement()!.status === 'W') {
                      <button
                        mat-icon-button
                        (click)="startEditItem(row)"
                        [attr.aria-label]="'Edytuj pozycję ' + row.itemNumber"
                      >
                        <mat-icon>edit</mat-icon>
                      </button>
                      <button
                        mat-icon-button
                        color="warn"
                        (click)="deleteItem(row)"
                        [attr.aria-label]="'Usuń pozycję ' + row.itemNumber"
                      >
                        <mat-icon>delete</mat-icon>
                      </button>
                    }
                  </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="itemColumns()"></tr>
                <tr mat-row *matRowDef="let row; columns: itemColumns()"></tr>
              </table>
            </div>
          }
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: [
    `
      .loading-container {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 48px;
        justify-content: center;
      }

      .error-banner {
        background-color: #ffebee;
        border: 1px solid #ef9a9a;
        border-radius: 4px;
        padding: 16px;
        color: #c62828;
      }

      .header-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
      }

      .header-actions {
        display: flex;
        gap: 8px;
      }

      .summary-card {
        margin-bottom: 16px;
      }

      .summary-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
        margin-top: 8px;
      }

      .summary-item {
        display: flex;
        flex-direction: column;
      }

      .summary-label {
        font-size: 0.75rem;
        color: #757575;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .summary-value {
        font-size: 1.25rem;
        font-weight: 500;
        color: #212121;
      }

      .summary-value.deposit {
        color: #2e7d32;
      }

      .summary-value.withdrawal {
        color: #c62828;
      }

      .notes {
        margin-top: 12px;
        color: #424242;
        font-size: 0.9rem;
      }

      .card-header-actions {
        margin-left: auto;
        display: flex;
        align-items: center;
      }

      mat-card-header {
        display: flex;
        align-items: center;
      }

      .full-width {
        width: 100%;
      }

      .table-wrapper {
        overflow-x: auto;
      }

      .items-table {
        min-width: 900px;
      }

      .empty-state {
        text-align: center;
        color: #757575;
        padding: 32px;
      }

      .inline-field-sm {
        width: 90px;
      }

      .inline-field-md {
        width: 160px;
      }

      .inline-field-lg {
        width: 220px;
      }

      mat-card-title mat-chip {
        margin-left: 8px;
        vertical-align: middle;
        font-size: 0.75rem;
      }
    `,
  ],
})
export class StatementDetailComponent implements OnInit {
  private readonly statementService = inject(StatementService);
  private readonly contractorService = inject(ContractorService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  @Input() id!: string;

  readonly statement = signal<BankStatementResponse | null>(null);
  readonly items = signal<EditableItem[]>([]);
  readonly contractors = signal<ContractorResponse[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly actionInProgress = signal(false);
  readonly savingItem = signal(false);

  readonly depositTotal = computed(() =>
    this.items()
      .filter((i) => !i.isNew && i.type === 'W')
      .reduce((sum, i) => sum + i.amount, 0)
  );

  readonly withdrawalTotal = computed(() =>
    this.items()
      .filter((i) => !i.isNew && i.type === 'Y')
      .reduce((sum, i) => sum + i.amount, 0)
  );

  readonly hasNewRow = computed(() => this.items().some((i) => i.isNew));

  readonly itemColumns = computed(() => {
    const base = [
      'itemNumber',
      'type',
      'contractorName',
      'amount',
      'title',
      'transactionDate',
      'bookingDate',
      'status',
    ];
    return this.statement()?.status === 'W' ? [...base, 'actions'] : base;
  });

  readonly editForm = new FormGroup({
    itemNumber: new FormControl<number | null>(null, Validators.required),
    type: new FormControl<ItemType>('W', {
      nonNullable: true,
      validators: Validators.required,
    }),
    contractorId: new FormControl<number | null>(null, Validators.required),
    amount: new FormControl<number | null>(null, Validators.required),
    title: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    transactionDate: new FormControl<Date | null>(null, Validators.required),
    entryDate: new FormControl<Date | null>(null),
  });

  ngOnInit(): void {
    this.loadStatement();
    this.loadContractors();
  }

  reload(): void {
    this.loadStatement();
  }

  loadStatement(): void {
    this.loading.set(true);
    this.error.set(null);

    this.statementService.getById(Number(this.id)).subscribe({
      next: (s) => {
        this.statement.set(s);
        this.items.set(s.items.map((i) => ({ ...i })));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(
          err?.error?.detail ?? err?.message ?? 'Nie można załadować wyciągu.'
        );
        this.loading.set(false);
      },
    });
  }

  private loadContractors(): void {
    this.contractorService.getAll().subscribe({
      next: (list) => this.contractors.set(list),
      error: () => {
        this.snackBar.open(
          'Nie udało się załadować listy kontrahentów',
          'Zamknij',
          { duration: 5000 }
        );
      },
    });
  }

  statusLabel(status: StatementStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  itemTypeLabel(type: ItemType): string {
    return ITEM_TYPE_LABELS[type] ?? type;
  }

  goBack(): void {
    this.router.navigate(['/statements']);
  }

  editStatement(): void {
    this.router.navigate(['/statements', this.id, 'edit']);
  }

  approveStatement(): void {
    const ref = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        data: {
          title: 'Zatwierdź wyciąg',
          message: 'Czy na pewno chcesz zatwierdzić ten wyciąg? Operacja jest nieodwracalna.',
          confirmLabel: 'Zatwierdź',
        },
      }
    );

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.actionInProgress.set(true);
      this.statementService.approve(Number(this.id)).subscribe({
        next: (s) => {
          this.statement.set(s);
          this.items.set(s.items.map((i) => ({ ...i })));
          this.actionInProgress.set(false);
          this.snackBar.open('Wyciąg zatwierdzony', 'Zamknij', { duration: 3000 });
        },
        error: (err) => {
          this.actionInProgress.set(false);
          const msg =
            err?.error?.detail ?? err?.message ?? 'Nie udało się zatwierdzić wyciągu.';
          this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
        },
      });
    });
  }

  cancelStatement(): void {
    const ref = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        data: {
          title: 'Anuluj wyciąg',
          message: 'Czy na pewno chcesz anulować ten wyciąg?',
          confirmLabel: 'Anuluj wyciąg',
          cancelLabel: 'Wróć',
        },
      }
    );

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.actionInProgress.set(true);
      this.statementService.cancel(Number(this.id)).subscribe({
        next: (s) => {
          this.statement.set(s);
          this.items.set(s.items.map((i) => ({ ...i })));
          this.actionInProgress.set(false);
          this.snackBar.open('Wyciąg anulowany', 'Zamknij', { duration: 3000 });
        },
        error: (err) => {
          this.actionInProgress.set(false);
          const msg =
            err?.error?.detail ?? err?.message ?? 'Nie udało się anulować wyciągu.';
          this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
        },
      });
    });
  }

  startEditItem(row: EditableItem): void {
    // Anuluj inne edycje
    this.items.update((list) =>
      list.map((i) =>
        i.id === row.id ? { ...i, isEditing: true } : { ...i, isEditing: false }
      )
    );

    this.editForm.patchValue({
      itemNumber: row.itemNumber,
      type: row.type,
      contractorId: row.contractorId,
      amount: row.amount,
      title: row.title,
      transactionDate: new Date(row.transactionDate),
      entryDate: row.entryDate ? new Date(row.entryDate) : null,
    });
  }

  cancelItemEdit(row: EditableItem): void {
    if (row.isNew) {
      this.items.update((list) => list.filter((i) => i !== row));
    } else {
      this.items.update((list) =>
        list.map((i) =>
          i.id === row.id ? { ...i, isEditing: false } : i
        )
      );
    }
    this.editForm.reset();
  }

  saveItemRow(row: EditableItem): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    const formValue = this.editForm.value;
    const body = {
      itemNumber: formValue.itemNumber!,
      type: formValue.type!,
      contractorId: formValue.contractorId!,
      amount: formValue.amount!,
      title: formValue.title!,
      transactionDate: toIsoDateString(formValue.transactionDate!),
      entryDate: formValue.entryDate
        ? toIsoDateString(formValue.entryDate)
        : toIsoDateString(formValue.transactionDate!),
    };

    this.savingItem.set(true);

    const request$ = row.isNew
      ? this.statementService.createItem(Number(this.id), body)
      : this.statementService.updateItem(Number(this.id), row.id!, body);

    request$.subscribe({
      next: () => {
        this.savingItem.set(false);
        this.editForm.reset();
        this.loadStatement();
        this.snackBar.open('Pozycja zapisana', 'Zamknij', { duration: 3000 });
      },
      error: (err) => {
        this.savingItem.set(false);
        const msg =
          err?.error?.detail ?? err?.message ?? 'Nie udało się zapisać pozycji.';
        this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
      },
    });
  }

  addNewItemRow(): void {
    const nextNumber =
      this.items().length > 0
        ? Math.max(...this.items().map((i) => i.itemNumber ?? 0)) + 1
        : 1;

    const newRow: EditableItem = {
      id: null,
      itemNumber: nextNumber,
      type: 'W',
      contractorId: null,
      contractorName: '',
      amount: 0,
      title: '',
      transactionDate: '',
      bookingDate: '',
      entryDate: '',
      status: 'W',
      isEditing: true,
      isNew: true,
    };

    this.editForm.patchValue({ itemNumber: nextNumber, transactionDate: new Date() });
    this.items.update((list) => [...list, newRow]);
  }

  deleteItem(row: EditableItem): void {
    const ref = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      {
        data: {
          title: 'Usuń pozycję',
          message: `Czy na pewno chcesz usunąć pozycję ${row.itemNumber}?`,
        },
      }
    );

    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.statementService.deleteItem(Number(this.id), row.id!).subscribe({
        next: () => {
          this.loadStatement();
          this.snackBar.open('Pozycja usunięta', 'Zamknij', { duration: 3000 });
        },
        error: (err) => {
          const msg =
            err?.error?.detail ?? err?.message ?? 'Nie udało się usunąć pozycji.';
          this.snackBar.open(msg, 'Zamknij', { duration: 5000 });
        },
      });
    });
  }

}
