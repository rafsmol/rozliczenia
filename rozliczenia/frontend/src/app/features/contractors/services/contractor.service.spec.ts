import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ContractorService, ContractorResponse } from './contractor.service';

describe('ContractorService', () => {
  let service: ContractorService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ContractorService],
    });
    service = TestBed.inject(ContractorService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('powinien zostać stworzony', () => {
    expect(service).toBeTruthy();
  });

  it('getAll() powinien wywołać GET /api/v1/contractors i zwrócić listę', () => {
    const mockList: ContractorResponse[] = [
      { id: 1, name: 'Firma ABC', createdAt: '2025-01-01T00:00:00Z' },
    ];

    service.getAll().subscribe((result) => {
      expect(result.length).toBe(1);
      expect(result[0].name).toBe('Firma ABC');
    });

    const req = httpMock.expectOne((r) => r.url === '/api/v1/contractors');
    expect(req.request.method).toBe('GET');
    req.flush(mockList);
  });

  it('create() powinien wywołać POST /api/v1/contractors z nazwą', () => {
    const mockContractor: ContractorResponse = {
      id: 2,
      name: 'Nowa firma',
      createdAt: '2025-01-02T00:00:00Z',
    };

    service.create('Nowa firma').subscribe((result) => {
      expect(result.id).toBe(2);
      expect(result.name).toBe('Nowa firma');
    });

    const req = httpMock.expectOne('/api/v1/contractors');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ name: 'Nowa firma' });
    req.flush(mockContractor);
  });
});
