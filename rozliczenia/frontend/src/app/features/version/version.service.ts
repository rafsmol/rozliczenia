import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface VersionResponse {
  version: string;
}

@Injectable({
  providedIn: 'root',
})
export class VersionService {
  private readonly http = inject(HttpClient);

  getVersion(): Observable<VersionResponse> {
    return this.http.get<VersionResponse>('/api/v1/version');
  }
}
