import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export type StatementStatus = 'W' | 'Z' | 'X';
export type ItemType = 'W' | 'Y';

export interface BankStatementSummaryResponse {
  id: number;
  statementDate: string;
  statementNumber: string;
  currency: string;
  iban: string;
  balanceOpening: number;
  balanceClosing: number;
  status: StatementStatus;
  itemCount: number;
  depositTotal: number;
  withdrawalTotal: number;
}

export interface StatementItemResponse {
  id: number;
  itemNumber: number;
  type: ItemType;
  contractorId: number;
  contractorName: string;
  amount: number;
  title: string;
  transactionDate: string;
  bookingDate: string;
  entryDate: string;
  status: StatementStatus;
}

export interface BankStatementResponse extends BankStatementSummaryResponse {
  notes: string | null;
  depositCount: number;
  withdrawalCount: number;
  items: StatementItemResponse[];
}

export interface CreateBankStatementRequest {
  statementDate: string;
  statementNumber: string;
  currency: string;
  iban: string;
  balanceOpening: number;
  notes?: string;
}

export type UpdateBankStatementRequest = CreateBankStatementRequest;

export interface CreateStatementItemRequest {
  itemNumber: number;
  type: ItemType;
  contractorId: number;
  amount: number;
  title: string;
  transactionDate: string;
  entryDate: string;
}

export type UpdateStatementItemRequest = CreateStatementItemRequest;

export interface StatementListParams {
  page?: number;
  size?: number;
  sort?: string;
  iban?: string;
  statementNumber?: string;
  statementDateFrom?: string;
  statementDateTo?: string;
}

@Injectable({ providedIn: 'root' })
export class StatementService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/bank-statements';

  getAll(
    params: StatementListParams = {}
  ): Observable<PageResponse<BankStatementSummaryResponse>> {
    let httpParams = new HttpParams()
      .set('page', (params.page ?? 0).toString())
      .set('size', (params.size ?? 20).toString())
      .set('sort', params.sort ?? 'statementDate,desc');

    if (params.iban) {
      httpParams = httpParams.set('iban', params.iban);
    }
    if (params.statementNumber) {
      httpParams = httpParams.set('statementNumber', params.statementNumber);
    }
    if (params.statementDateFrom) {
      httpParams = httpParams.set('statementDateFrom', params.statementDateFrom);
    }
    if (params.statementDateTo) {
      httpParams = httpParams.set('statementDateTo', params.statementDateTo);
    }

    return this.http.get<PageResponse<BankStatementSummaryResponse>>(
      this.baseUrl,
      { params: httpParams }
    );
  }

  getById(id: number): Observable<BankStatementResponse> {
    return this.http.get<BankStatementResponse>(`${this.baseUrl}/${id}`);
  }

  create(
    body: CreateBankStatementRequest
  ): Observable<BankStatementResponse> {
    return this.http.post<BankStatementResponse>(this.baseUrl, body);
  }

  update(
    id: number,
    body: UpdateBankStatementRequest
  ): Observable<BankStatementResponse> {
    return this.http.put<BankStatementResponse>(`${this.baseUrl}/${id}`, body);
  }

  approve(id: number): Observable<BankStatementResponse> {
    return this.http.post<BankStatementResponse>(
      `${this.baseUrl}/${id}/approve`,
      {}
    );
  }

  cancel(id: number): Observable<BankStatementResponse> {
    return this.http.post<BankStatementResponse>(
      `${this.baseUrl}/${id}/cancel`,
      {}
    );
  }

  createItem(
    statementId: number,
    body: CreateStatementItemRequest
  ): Observable<StatementItemResponse> {
    return this.http.post<StatementItemResponse>(
      `${this.baseUrl}/${statementId}/items`,
      body
    );
  }

  updateItem(
    statementId: number,
    itemId: number,
    body: UpdateStatementItemRequest
  ): Observable<StatementItemResponse> {
    return this.http.put<StatementItemResponse>(
      `${this.baseUrl}/${statementId}/items/${itemId}`,
      body
    );
  }

  deleteItem(statementId: number, itemId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/${statementId}/items/${itemId}`
    );
  }

  getIbanStatus(iban: string): Observable<{ suggestedOpeningBalance: number; hasPendingStatement: boolean }> {
    return this.http.get<{ suggestedOpeningBalance: number; hasPendingStatement: boolean }>(
      `${this.baseUrl}/suggested-opening-balance`,
      { params: new HttpParams().set('iban', iban) }
    );
  }
}
