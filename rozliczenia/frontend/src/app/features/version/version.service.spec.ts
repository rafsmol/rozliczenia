import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { VersionService, VersionResponse } from './version.service';

describe('VersionService', () => {
  let service: VersionService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VersionService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call GET /api/v1/version', () => {
    const mockResponse: VersionResponse = { version: '0.0.1-SNAPSHOT' };

    service.getVersion().subscribe((response) => {
      expect(response.version).toBe('0.0.1-SNAPSHOT');
    });

    const req = httpTesting.expectOne('/api/v1/version');
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('should return observable with version data', () => {
    const mockResponse: VersionResponse = { version: '1.2.3' };
    let result: VersionResponse | undefined;

    service.getVersion().subscribe((response) => {
      result = response;
    });

    const req = httpTesting.expectOne('/api/v1/version');
    req.flush(mockResponse);

    expect(result).toEqual({ version: '1.2.3' });
  });
});
