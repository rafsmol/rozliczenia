import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ContractorListComponent } from './contractor-list.component';
import { ContractorService, ContractorResponse } from '../services/contractor.service';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';

const mockPage: ContractorResponse[] = [
  { id: 1, name: 'Firma ABC', createdAt: '2025-01-01T00:00:00Z' },
];

describe('ContractorListComponent', () => {
  let fixture: ComponentFixture<ContractorListComponent>;
  let component: ContractorListComponent;
  let contractorServiceSpy: jasmine.SpyObj<ContractorService>;
  let snackBarSpy: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    contractorServiceSpy = jasmine.createSpyObj('ContractorService', ['getAll', 'create']);
    snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);
    contractorServiceSpy.getAll.and.returnValue(of(mockPage));

    await TestBed.configureTestingModule({
      imports: [ContractorListComponent, NoopAnimationsModule],
      providers: [
        { provide: ContractorService, useValue: contractorServiceSpy },
        { provide: MatSnackBar, useValue: snackBarSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ContractorListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('powinien zostać stworzony', () => {
    expect(component).toBeTruthy();
  });

  it('powinien załadować kontrahentów przy inicjalizacji', fakeAsync(() => {
    tick();
    fixture.detectChanges();

    expect(contractorServiceSpy.getAll).toHaveBeenCalled();
    expect(component.contractors().length).toBe(1);
    expect(component.loading()).toBeFalse();
  }));

  it('powinien wyświetlić komunikat błędu gdy serwis zwróci błąd', fakeAsync(() => {
    contractorServiceSpy.getAll.and.returnValue(
      throwError(() => ({ message: 'Server error' }))
    );
    component.loadContractors();
    tick();
    fixture.detectChanges();

    expect(component.error()).toBe('Server error');
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="alert"]')).toBeTruthy();
  }));

  it('powinien walidować pole nazwy (required)', () => {
    component.nameControl.setValue('');
    component.addContractor();
    expect(component.nameControl.touched).toBeTrue();
    expect(contractorServiceSpy.create).not.toHaveBeenCalled();
  });

  it('powinien walidować pole nazwy (minlength)', () => {
    component.nameControl.setValue('A');
    component.addContractor();
    expect(contractorServiceSpy.create).not.toHaveBeenCalled();
  });

  it('powinien wyświetlić błąd gdy create() zwróci błąd', fakeAsync(() => {
    contractorServiceSpy.create.and.returnValue(throwError(() => ({ message: 'Błąd serwera' })));

    component.nameControl.setValue('Firma XYZ');
    component.addContractor();
    tick();

    expect(snackBarSpy.open).toHaveBeenCalledWith('Błąd serwera', 'Zamknij', jasmine.any(Object));
    expect(component.saving()).toBeFalse();
  }));

  it('powinien dodać kontrahenta i odświeżyć listę', fakeAsync(() => {
    const newContractor: ContractorResponse = { id: 2, name: 'Nowy', createdAt: '2025-02-01T00:00:00Z' };
    contractorServiceSpy.create.and.returnValue(of(newContractor));
    contractorServiceSpy.getAll.and.returnValue(of([...mockPage, newContractor]));

    component.nameControl.setValue('Nowy');
    component.addContractor();
    tick();
    fixture.detectChanges();

    expect(component.contractors().length).toBe(2);
    expect(component.nameControl.value).toBe('');
    expect(snackBarSpy.open).toHaveBeenCalledWith('Kontrahent dodany', 'Zamknij', jasmine.any(Object));
  }));
});
