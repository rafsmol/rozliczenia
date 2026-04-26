import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { APP_ROUTES } from './app.routes';

describe('AppComponent (smoke)', () => {
  let fixture: ComponentFixture<AppComponent>;
  let component: AppComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent, NoopAnimationsModule],
      providers: [provideRouter(APP_ROUTES)],
    }).compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('powinien zostać stworzony', () => {
    expect(component).toBeTruthy();
  });

  it('powinien renderować mat-sidenav-container', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('mat-sidenav-container')).toBeTruthy();
  });

  it('powinien zawierać link do wyciągów bankowych', () => {
    const el: HTMLElement = fixture.nativeElement;
    const links = el.querySelectorAll('a[mat-list-item]');
    const texts = Array.from(links).map((l) => l.textContent ?? '');
    expect(texts.some((t) => t.includes('Wyciągi bankowe'))).toBeTrue();
  });

  it('powinien zawierać link do kontrahentów', () => {
    const el: HTMLElement = fixture.nativeElement;
    const links = el.querySelectorAll('a[mat-list-item]');
    const texts = Array.from(links).map((l) => l.textContent ?? '');
    expect(texts.some((t) => t.includes('Kontrahenci'))).toBeTrue();
  });
});
