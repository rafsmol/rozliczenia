import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { VersionComponent } from './version.component';
import { VersionService } from './version.service';

describe('VersionComponent', () => {
  let fixture: ComponentFixture<VersionComponent>;
  let component: VersionComponent;
  let versionServiceSpy: jasmine.SpyObj<VersionService>;

  function setupWithSpy(spy: jasmine.SpyObj<VersionService>): void {
    TestBed.configureTestingModule({
      imports: [VersionComponent],
      providers: [{ provide: VersionService, useValue: spy }],
    });
    fixture = TestBed.createComponent(VersionComponent);
    component = fixture.componentInstance;
  }

  describe('when service returns data', () => {
    beforeEach(() => {
      versionServiceSpy = jasmine.createSpyObj('VersionService', ['getVersion']);
      versionServiceSpy.getVersion.and.returnValue(
        of({ version: '0.0.1-SNAPSHOT' })
      );
      setupWithSpy(versionServiceSpy);
    });

    it('should create', () => {
      fixture.detectChanges();
      expect(component).toBeTruthy();
    });

    it('should display version text', fakeAsync(() => {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('Rozliczenia');
      expect(el.textContent).toContain('0.0.1-SNAPSHOT');
    }));

    it('should set loading to false after response', fakeAsync(() => {
      fixture.detectChanges();
      tick();

      expect(component.loading()).toBeFalse();
    }));

    it('should set version signal correctly', fakeAsync(() => {
      fixture.detectChanges();
      tick();

      expect(component.version()).toBe('0.0.1-SNAPSHOT');
      expect(component.error()).toBeNull();
    }));
  });

  describe('when service returns HTTP error', () => {
    beforeEach(() => {
      versionServiceSpy = jasmine.createSpyObj('VersionService', ['getVersion']);
      versionServiceSpy.getVersion.and.returnValue(
        throwError(() => ({
          error: {
            type: 'about:blank',
            title: 'Internal Server Error',
            status: 500,
            detail: 'Brak rekordu wersji w bazie danych.',
          },
          message: 'Http failure response for /api/v1/version: 500',
        }))
      );
      setupWithSpy(versionServiceSpy);
    });

    it('should display error message when service throws', fakeAsync(() => {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('Nie można pobrać wersji aplikacji');
      expect(el.textContent).toContain('Brak rekordu wersji w bazie danych.');
    }));

    it('should set error signal and clear loading', fakeAsync(() => {
      fixture.detectChanges();
      tick();

      expect(component.loading()).toBeFalse();
      expect(component.error()).toBe('Brak rekordu wersji w bazie danych.');
      expect(component.version()).toBeNull();
    }));

    it('should render error with role="alert" for accessibility', fakeAsync(() => {
      fixture.detectChanges();
      tick();
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      const alertEl = el.querySelector('[role="alert"]');
      expect(alertEl).toBeTruthy();
    }));
  });

  describe('when service error has no detail field', () => {
    beforeEach(() => {
      versionServiceSpy = jasmine.createSpyObj('VersionService', ['getVersion']);
      versionServiceSpy.getVersion.and.returnValue(
        throwError(() => ({
          message: 'Network error',
        }))
      );
      setupWithSpy(versionServiceSpy);
    });

    it('should fall back to error message', fakeAsync(() => {
      fixture.detectChanges();
      tick();

      expect(component.error()).toBe('Network error');
    }));
  });
});
