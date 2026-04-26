import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog.component';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

describe('ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmDialogComponent>;
  let component: ConfirmDialogComponent;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<ConfirmDialogComponent>>;

  const dialogData: ConfirmDialogData = {
    title: 'Potwierdzenie',
    message: 'Czy na pewno chcesz wykonać tę akcję?',
  };

  beforeEach(async () => {
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);

    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: dialogData },
        { provide: MatDialogRef, useValue: dialogRefSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('powinien zostać stworzony', () => {
    expect(component).toBeTruthy();
  });

  it('powinien wyświetlić tytuł i treść', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Potwierdzenie');
    expect(el.textContent).toContain('Czy na pewno chcesz wykonać tę akcję?');
  });

  it('powinien zamknąć dialog z true po confirm()', () => {
    component.confirm();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(true);
  });

  it('powinien zamknąć dialog z false po cancel()', () => {
    component.cancel();
    expect(dialogRefSpy.close).toHaveBeenCalledWith(false);
  });

  it('powinien używać domyślnych etykiet Tak/Nie', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Tak');
    expect(el.textContent).toContain('Nie');
  });
});
