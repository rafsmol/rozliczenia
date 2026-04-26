import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { StatementFormComponent } from './statement-form.component';
import { StatementService, BankStatementResponse } from '../services/statement.service';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { provideNativeDateAdapter } from '@angular/material/core';
import { Router } from '@angular/router';

const mockStatement: BankStatementResponse = {
  id: 1,
  statementDate: '2025-01-15',
  statementNumber: 'WYC/2025/001',
  currency: 'PLN',
  iban: 'PL61109010140000071219812874',
  balanceOpening: 1000,
  balanceClosing: 1500,
  status: 'W',
  itemCount: 0,
  depositTotal: 500,
  withdrawalTotal: 0,
  notes: null,
  depositCount: 0,
  withdrawalCount: 0,
  items: [],
};

describe('StatementFormComponent', () => {
  let fixture: ComponentFixture<StatementFormComponent>;
  let component: StatementFormComponent;
  let statementServiceSpy: jasmine.SpyObj<StatementService>;
  let snackBarOpenSpy: jasmine.Spy;
  let router: Router;

  beforeEach(async () => {
    statementServiceSpy = jasmine.createSpyObj('StatementService', [
      'getById',
      'create',
      'update',
      'getIbanStatus',
    ]);
    statementServiceSpy.getIbanStatus.and.returnValue(of({ suggestedOpeningBalance: 0, hasPendingStatement: false }));

    await TestBed.configureTestingModule({
      imports: [StatementFormComponent, NoopAnimationsModule],
      providers: [
        { provide: StatementService, useValue: statementServiceSpy },
        provideRouter([]),
        provideNativeDateAdapter(),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(StatementFormComponent);
    component = fixture.componentInstance;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    snackBarOpenSpy = spyOn((component as any)['snackBar'], 'open');
  });

  it('powinien zostać stworzony', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('powinien być w trybie tworzenia gdy brak id', () => {
    fixture.detectChanges();
    expect(component.isEdit()).toBeFalse();
  });

  it('powinien być w trybie edycji gdy podano id', fakeAsync(() => {
    statementServiceSpy.getById.and.returnValue(of(mockStatement));
    component.id = '1';
    fixture.detectChanges();
    tick();
    expect(component.isEdit()).toBeTrue();
    expect(statementServiceSpy.getById).toHaveBeenCalledWith(1);
  }));

  it('powinien walidować wymagane pola po submit', () => {
    fixture.detectChanges();
    component.save();
    expect(component.form.controls.statementNumber.touched).toBeTrue();
    expect(statementServiceSpy.create).not.toHaveBeenCalled();
  });

  it('powinien walidować format IBAN', () => {
    fixture.detectChanges();
    component.form.controls.iban.setValue('INVALID-IBAN');
    component.form.controls.iban.markAsTouched();
    expect(component.form.controls.iban.hasError('ibanFormat')).toBeTrue();
  });

  it('powinien zaakceptować poprawny IBAN', () => {
    fixture.detectChanges();
    component.form.controls.iban.setValue('PL61109010140000071219812874');
    expect(component.form.controls.iban.hasError('ibanFormat')).toBeFalse();
  });

  it('powinien wyświetlić błąd gdy create() zwróci błąd', fakeAsync(() => {
    statementServiceSpy.create.and.returnValue(throwError(() => ({ message: 'Błąd serwera' })));
    fixture.detectChanges();

    component.form.setValue({
      statementDate: new Date('2025-01-15'),
      statementNumber: 'WYC/2025/001',
      currency: 'PLN',
      iban: 'PL61109010140000071219812874',
      balanceOpening: 1000,
      notes: '',
    });

    component.save();
    tick();

    expect(snackBarOpenSpy).toHaveBeenCalledWith('Błąd serwera', 'Zamknij', jasmine.any(Object));
  }));

  it('powinien wywołać create() przy zapisie nowego wyciągu', fakeAsync(() => {
    statementServiceSpy.create.and.returnValue(of(mockStatement));
    fixture.detectChanges();

    component.form.setValue({
      statementDate: new Date('2025-01-15'),
      statementNumber: 'WYC/2025/001',
      currency: 'PLN',
      iban: 'PL61109010140000071219812874',
      balanceOpening: 1000,
      notes: '',
    });

    const navigateSpy = spyOn(router, 'navigate');
    component.save();
    tick();

    expect(statementServiceSpy.create).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/statements', 1]);
  }));

  // ---------------------------------------------------------------------------
  // REQ-017 — setupIbanSuggestion() / getIbanStatus()
  // ---------------------------------------------------------------------------

  describe('setupIbanSuggestion()', () => {
    const VALID_IBAN = 'PL61109010140000071219812874';

    it('TC-FE-SOB01: gdy IBAN jest poprawny i brak pending → balanceOpening (pristine) jest ustawiany', fakeAsync(() => {
      statementServiceSpy.getIbanStatus.and.returnValue(
        of({ suggestedOpeningBalance: 1234.56, hasPendingStatement: false })
      );

      fixture.detectChanges(); // ngOnInit → setupIbanSuggestion()

      component.form.controls.iban.setValue(VALID_IBAN);
      tick(400); // debounceTime(400)

      expect(statementServiceSpy.getIbanStatus).toHaveBeenCalledWith(VALID_IBAN);
      expect(component.form.controls.balanceOpening.value).toBe(1234.56);
    }));

    it('TC-FE-SOB02: gdy endpoint zwraca błąd → brak crash, subskrypcja pozostaje aktywna (catchError → EMPTY)', fakeAsync(() => {
      statementServiceSpy.getIbanStatus.and.returnValue(
        throwError(() => new Error('500 Internal Server Error'))
      );

      fixture.detectChanges();
      component.form.controls.balanceOpening.setValue(999);

      expect(() => {
        component.form.controls.iban.setValue(VALID_IBAN);
        tick(400);
      }).not.toThrow();

      // Komponent wciąż żyje, balanceOpening nie zostało wyzerowane przez crash
      expect(component).toBeTruthy();
      expect(component.form.controls.balanceOpening.value).toBe(999);
    }));

    it('TC-FE-SOB03: gdy IBAN jest niepoprawny (błąd walidacji) → getIbanStatus NIE jest wywoływane', fakeAsync(() => {
      statementServiceSpy.getIbanStatus.and.returnValue(
        of({ suggestedOpeningBalance: 5000, hasPendingStatement: false })
      );

      fixture.detectChanges();
      statementServiceSpy.getIbanStatus.calls.reset();

      component.form.controls.iban.setValue('INVALID-IBAN');
      tick(400);

      expect(statementServiceSpy.getIbanStatus).not.toHaveBeenCalled();
    }));

    it('TC-FE-SOB04: ten sam IBAN wpisany dwukrotnie (distinctUntilChanged) → endpoint wywołany tylko raz', fakeAsync(() => {
      statementServiceSpy.getIbanStatus.and.returnValue(
        of({ suggestedOpeningBalance: 0, hasPendingStatement: false })
      );

      fixture.detectChanges();
      statementServiceSpy.getIbanStatus.calls.reset();

      component.form.controls.iban.setValue(VALID_IBAN);
      tick(400);
      component.form.controls.iban.setValue(VALID_IBAN); // ta sama wartość
      tick(400);

      expect(statementServiceSpy.getIbanStatus).toHaveBeenCalledTimes(1);
    }));

    it('TC-FE-SOB05: gdy hasPendingStatement=true → balanceOpening NIE jest nadpisywane', fakeAsync(() => {
      statementServiceSpy.getIbanStatus.and.returnValue(
        of({ suggestedOpeningBalance: 9999, hasPendingStatement: true })
      );

      fixture.detectChanges();
      component.form.controls.balanceOpening.setValue(100);

      component.form.controls.iban.setValue(VALID_IBAN);
      tick(400);

      // balanceOpening nie zostało zmienione — pending statement blokuje sugestię
      expect(component.form.controls.balanceOpening.value).toBe(100);
    }));

    it('TC-FE-SOB06: w trybie edycji setupIbanSuggestion NIE jest rejestrowane → getIbanStatus nie jest wywoływane', fakeAsync(() => {
      statementServiceSpy.getById.and.returnValue(of(mockStatement));
      statementServiceSpy.getIbanStatus.and.returnValue(
        of({ suggestedOpeningBalance: 9999, hasPendingStatement: false })
      );

      component.id = '1'; // tryb edycji
      fixture.detectChanges();
      tick();

      statementServiceSpy.getIbanStatus.calls.reset();

      // Zmiana IBAN w trybie edycji nie powinna wywoływać endpointu
      component.form.controls.iban.setValue(VALID_IBAN);
      tick(400);

      expect(statementServiceSpy.getIbanStatus).not.toHaveBeenCalled();
    }));
  });
});
