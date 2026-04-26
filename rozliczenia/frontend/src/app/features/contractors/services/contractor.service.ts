import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ContractorResponse {
  id: number;
  name: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class ContractorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/contractors';

  getAll(): Observable<ContractorResponse[]> {
    return this.http.get<ContractorResponse[]>(this.baseUrl);
  }

  create(name: string): Observable<ContractorResponse> {
    return this.http.post<ContractorResponse>(this.baseUrl, { name });
  }
}
