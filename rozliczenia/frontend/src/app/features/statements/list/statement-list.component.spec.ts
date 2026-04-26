import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { registerLocaleData } from '@angular/common';
import localePl from '@angular/common/locales/pl';
import { LOCALE_ID } from '@angular/core';
import { StatementListComponent } from './statement-list.component';
import { StatementService, BankStatementSummaryResponse } from '../services/statement.service';
import { PageResponse } from '../services/statement.service';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideNativeDateAdapter } from '@angular/material/core';

const mockSummary: BankStatementSummaryResponse = {
  id: 1,
  statementDate: '2025-01-15',
  statementNumber: 'WYC/2025/001',
  currency: 'PLN',
  iban: 'PL61109010140000071219812874',
  balanceOpening: 1000,
  balanceClosing: 1500,
  status: 'W',
  itemCount: 2,
  depositTotal: 500,
  withdrawalTotal: 0,
};

const mockPage: PageResponse<BankStatementSummaryResponse> = {
  content: [mockSummary],
  totalElements: 1,
  totalPages: 1,
  number: 0,
  size: 20,
};

const emptyPage: PageResponse<BankStatementSummaryResponse> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: 20,
};

describe('StatementListComponent', () => {
  let fixture: ComponentFixture<StatementListComponent>;
  let component: StatementListComponent;
  let statementServiceSpy: jasmine.SpyObj<StatementService>;

  beforeAll(() => {
    registerLocaleData(localePl, 'pl');
  });

  beforeEach(async () => {
    statementServiceSpy = jasmine.createSpyObj('StatementService', ['getAll']);
    statementServiceSpy.getAll.and.returnValue(of(mockPage));

    await TestBed.configureTestingModule({
      imports: [StatementListComponent, NoopAnimationsModule],
      providers: [
        { provide: StatementService, useValue: statementServiceSpy },
        provideRouter([]),
        provideNativeDateAdapter(),
        { provide: LOCALE_ID, useValue: 'pl' },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StatementListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('powinien zostać stworzony', () => {
    expect(component).toBeTruthy();
  });

  it('powinien załadować wyciągi przy inicjalizacji', fakeAsync(() => {
    tick();
    fixture.detectChanges();

    expect(statementServiceSpy.getAll).toHaveBeenCalled();
    expect(component.statements().length).toBe(1);
    expect(component.loading()).toBeFalse();
  }));

  it('powinien wyświetlić komunikat "Brak wyciągów" gdy lista pusta', fakeAsync(() => {
    statementServiceSpy.getAll.and.returnValue(of(emptyPage));
    component.loadStatements();
    tick();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Brak wyciągów');
  }));

  it('powinien wyświetlić błąd gdy serwis zwróci błąd', fakeAsync(() => {
    statementServiceSpy.getAll.and.returnValue(
      throwError(() => ({ message: 'Błąd połączenia' }))
    );
    component.loadStatements();
    tick();
    fixture.detectChanges();

    expect(component.error()).toBe('Błąd połączenia');
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="alert"]')).toBeTruthy();
  }));

  it('statusLabel() powinien zwrócić polską nazwę statusu', () => {
    expect(component.statusLabel('W')).toBe('Wprowadzony');
    expect(component.statusLabel('Z')).toBe('Zatwierdzony');
    expect(component.statusLabel('X')).toBe('Anulowany');
  });

  it('clearFilters() powinien wyczyścić formularz', () => {
    component.filterForm.controls.iban.setValue('PL12345');
    component.clearFilters();
    expect(component.filterForm.controls.iban.value).toBeNull();
  });
});
