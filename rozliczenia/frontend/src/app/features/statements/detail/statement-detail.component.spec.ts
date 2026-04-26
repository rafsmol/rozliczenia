import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { registerLocaleData } from '@angular/common';
import localePl from '@angular/common/locales/pl';
import { LOCALE_ID } from '@angular/core';
import { StatementDetailComponent } from './statement-detail.component';
import { StatementService, BankStatementResponse } from '../services/statement.service';
import { ContractorService, ContractorResponse } from '../../contractors/services/contractor.service';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideNativeDateAdapter } from '@angular/material/core';

const mockStatement: BankStatementResponse = {
  id: 1,
  statementDate: '2025-01-15',
  statementNumber: 'WYC/2025/001',
  currency: 'PLN',
  iban: 'PL61109010140000071219812874',
  balanceOpening: 1000,
  balanceClosing: 1500,
  status: 'W',
  itemCount: 1,
  depositTotal: 500,
  withdrawalTotal: 0,
  notes: 'Test',
  depositCount: 1,
  withdrawalCount: 0,
  items: [
    {
      id: 10,
      itemNumber: 1,
      type: 'W',
      contractorId: 1,
      contractorName: 'Firma ABC',
      amount: 500,
      title: 'Przelew testowy',
      transactionDate: '2025-01-14',
      bookingDate: '2025-01-15',
      entryDate: '2025-01-15',
      status: 'W',
    },
  ],
};

const mockContractorsPage: ContractorResponse[] = [
  { id: 1, name: 'Firma ABC', createdAt: '2025-01-01T00:00:00Z' },
];

describe('StatementDetailComponent', () => {
  let fixture: ComponentFixture<StatementDetailComponent>;
  let component: StatementDetailComponent;
  let statementServiceSpy: jasmine.SpyObj<StatementService>;
  let contractorServiceSpy: jasmine.SpyObj<ContractorService>;
  let snackBarOpenSpy: jasmine.Spy;
  let dialogOpenSpy: jasmine.Spy;

  beforeAll(() => {
    registerLocaleData(localePl, 'pl');
  });

  beforeEach(async () => {
    statementServiceSpy = jasmine.createSpyObj('StatementService', [
      'getById',
      'approve',
      'cancel',
      'createItem',
      'updateItem',
      'deleteItem',
    ]);
    contractorServiceSpy = jasmine.createSpyObj('ContractorService', ['getAll']);

    statementServiceSpy.getById.and.returnValue(of(mockStatement));
    contractorServiceSpy.getAll.and.returnValue(of(mockContractorsPage));

    await TestBed.configureTestingModule({
      imports: [StatementDetailComponent, NoopAnimationsModule],
      providers: [
        { provide: StatementService, useValue: statementServiceSpy },
        { provide: ContractorService, useValue: contractorServiceSpy },
        provideRouter([]),
        provideNativeDateAdapter(),
        { provide: LOCALE_ID, useValue: 'pl' },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StatementDetailComponent);
    component = fixture.componentInstance;
    component.id = '1';

    // Spy directly on the component's injected instances to guarantee correct target
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    snackBarOpenSpy = spyOn((component as any)['snackBar'], 'open');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dialogOpenSpy = spyOn((component as any)['dialog'], 'open').and.returnValue(
      { afterClosed: () => of(false) } as any
    );

    fixture.detectChanges();
  });

  it('powinien zostać stworzony', () => {
    expect(component).toBeTruthy();
  });

  it('powinien załadować wyciąg przy inicjalizacji', fakeAsync(() => {
    tick();
    fixture.detectChanges();

    expect(statementServiceSpy.getById).toHaveBeenCalledWith(1);
    expect(component.statement()).toBeTruthy();
    expect(component.statement()?.statementNumber).toBe('WYC/2025/001');
    expect(component.loading()).toBeFalse();
  }));

  it('powinien wyświetlić błąd gdy serwis zwróci błąd', fakeAsync(() => {
    statementServiceSpy.getById.and.returnValue(
      throwError(() => ({ message: 'Not found' }))
    );
    component.loadStatement();
    tick();
    fixture.detectChanges();

    expect(component.error()).toBe('Not found');
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="alert"]')).toBeTruthy();
  }));

  it('powinien obliczyć depositTotal z pozycji W', fakeAsync(() => {
    tick();
    expect(component.depositTotal()).toBe(500);
    expect(component.withdrawalTotal()).toBe(0);
  }));

  it('statusLabel() powinien zwrócić polską nazwę statusu', () => {
    expect(component.statusLabel('W')).toBe('Wprowadzony');
    expect(component.statusLabel('Z')).toBe('Zatwierdzony');
    expect(component.statusLabel('X')).toBe('Anulowany');
  });

  it('itemTypeLabel() powinien zwrócić polską nazwę typu', () => {
    expect(component.itemTypeLabel('W')).toBe('Wpłata');
    expect(component.itemTypeLabel('Y')).toBe('Wypłata');
  });

  it('addNewItemRow() powinien dodać nowy wiersz do listy', fakeAsync(() => {
    tick();
    const before = component.items().length;
    component.addNewItemRow();
    expect(component.items().length).toBe(before + 1);
    expect(component.hasNewRow()).toBeTrue();
  }));

  it('cancelItemEdit() dla nowego wiersza powinien go usunąć', fakeAsync(() => {
    tick();
    component.addNewItemRow();
    const newRow = component.items().find((i) => i.isNew)!;
    component.cancelItemEdit(newRow);
    expect(component.hasNewRow()).toBeFalse();
  }));

  it('itemColumns() powinien zawierać "actions" dla statusu W', fakeAsync(() => {
    tick();
    expect(component.itemColumns()).toContain('actions');
  }));

  it('approveStatement() powinien zatwierdzić wyciąg po potwierdzeniu w dialogu', fakeAsync(() => {
    const approvedStatement = { ...mockStatement, status: 'Z' as const };
    statementServiceSpy.approve.and.returnValue(of(approvedStatement));
    dialogOpenSpy.and.returnValue({ afterClosed: () => of(true) } as any);

    component.approveStatement();
    tick();

    expect(statementServiceSpy.approve).toHaveBeenCalledWith(1);
    expect(component.statement()?.status).toBe('Z');
    expect(snackBarOpenSpy).toHaveBeenCalledWith('Wyciąg zatwierdzony', 'Zamknij', jasmine.any(Object));
  }));

  it('approveStatement() powinien zaniechać gdy dialog odrzucony', fakeAsync(() => {
    dialogOpenSpy.and.returnValue({ afterClosed: () => of(false) } as any);

    component.approveStatement();
    tick();

    expect(statementServiceSpy.approve).not.toHaveBeenCalled();
  }));

  it('approveStatement() powinien wyświetlić błąd gdy serwis zwróci błąd', fakeAsync(() => {
    dialogOpenSpy.and.returnValue({ afterClosed: () => of(true) } as any);
    statementServiceSpy.approve.and.returnValue(throwError(() => ({ message: 'Błąd serwera' })));

    component.approveStatement();
    tick();

    expect(snackBarOpenSpy).toHaveBeenCalledWith('Błąd serwera', 'Zamknij', jasmine.any(Object));
  }));

  it('cancelStatement() powinien anulować wyciąg po potwierdzeniu w dialogu', fakeAsync(() => {
    const cancelledStatement = { ...mockStatement, status: 'X' as const };
    statementServiceSpy.cancel.and.returnValue(of(cancelledStatement));
    dialogOpenSpy.and.returnValue({ afterClosed: () => of(true) } as any);

    component.cancelStatement();
    tick();

    expect(statementServiceSpy.cancel).toHaveBeenCalledWith(1);
    expect(component.statement()?.status).toBe('X');
    expect(snackBarOpenSpy).toHaveBeenCalledWith('Wyciąg anulowany', 'Zamknij', jasmine.any(Object));
  }));

  it('cancelStatement() powinien zaniechać gdy dialog odrzucony', fakeAsync(() => {
    dialogOpenSpy.and.returnValue({ afterClosed: () => of(false) } as any);

    component.cancelStatement();
    tick();

    expect(statementServiceSpy.cancel).not.toHaveBeenCalled();
  }));
});
