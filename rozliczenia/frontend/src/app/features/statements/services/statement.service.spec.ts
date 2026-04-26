import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {
  StatementService,
  BankStatementSummaryResponse,
  BankStatementResponse,
} from './statement.service';
import { PageResponse } from './statement.service';

const mockSummary: BankStatementSummaryResponse = {
  id: 1,
  statementDate: '2025-01-01',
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

const mockDetail: BankStatementResponse = {
  ...mockSummary,
  notes: null,
  depositCount: 1,
  withdrawalCount: 0,
  items: [],
};

describe('StatementService', () => {
  let service: StatementService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [StatementService],
    });
    service = TestBed.inject(StatementService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('powinien zostać stworzony', () => {
    expect(service).toBeTruthy();
  });

  it('getAll() powinien wywołać GET z parametrami', () => {
    const mockPage: PageResponse<BankStatementSummaryResponse> = {
      content: [mockSummary],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 20,
    };

    service.getAll({ page: 0, size: 20 }).subscribe((result) => {
      expect(result.content.length).toBe(1);
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url === '/api/v1/bank-statements' &&
        r.params.get('page') === '0' &&
        r.params.get('size') === '20'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockPage);
  });

  it('getById() powinien wywołać GET /api/v1/bank-statements/{id}', () => {
    service.getById(1).subscribe((result) => {
      expect(result.id).toBe(1);
    });

    const req = httpMock.expectOne('/api/v1/bank-statements/1');
    expect(req.request.method).toBe('GET');
    req.flush(mockDetail);
  });

  it('create() powinien wywołać POST', () => {
    service
      .create({
        statementDate: '2025-01-01',
        statementNumber: 'WYC/2025/001',
        currency: 'PLN',
        iban: 'PL61109010140000071219812874',
        balanceOpening: 1000,
      })
      .subscribe((result) => {
        expect(result.id).toBe(1);
      });

    const req = httpMock.expectOne('/api/v1/bank-statements');
    expect(req.request.method).toBe('POST');
    req.flush(mockDetail);
  });

  it('approve() powinien wywołać POST .../approve i zwrócić status Z', () => {
    const approvedDetail = { ...mockDetail, status: 'Z' as const };
    service.approve(1).subscribe((result) => {
      expect(result.status).toBe('Z');
    });

    const req = httpMock.expectOne('/api/v1/bank-statements/1/approve');
    expect(req.request.method).toBe('POST');
    req.flush(approvedDetail);
  });

  it('cancel() powinien wywołać POST .../cancel', () => {
    service.cancel(1).subscribe();

    const req = httpMock.expectOne('/api/v1/bank-statements/1/cancel');
    expect(req.request.method).toBe('POST');
    req.flush(mockDetail);
  });

  it('deleteItem() powinien wywołać DELETE .../items/{itemId}', () => {
    service.deleteItem(1, 42).subscribe();

    const req = httpMock.expectOne('/api/v1/bank-statements/1/items/42');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('getIbanStatus() powinien wywołać GET z parametrem iban', () => {
    service.getIbanStatus('PL61109010140000071219812874').subscribe((result) => {
      expect(result.suggestedOpeningBalance).toBe(1500);
      expect(result.hasPendingStatement).toBeFalse();
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url === '/api/v1/bank-statements/suggested-opening-balance' &&
        r.params.get('iban') === 'PL61109010140000071219812874'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ suggestedOpeningBalance: 1500, hasPendingStatement: false });
  });
});
