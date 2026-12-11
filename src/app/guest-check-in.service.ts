import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import {
  GuestCheckInCodeRequest,
  GuestCheckInSubmissionRequest,
  GuestCheckInSubmissionResponse,
  GuestCheckInValidationResponse
} from './guest-check-in.models';

@Injectable({ providedIn: 'root' })
export class GuestCheckInService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/guest-check-in/public`;

  validateCode(request: GuestCheckInCodeRequest): Observable<GuestCheckInValidationResponse> {
    return this.http.post<GuestCheckInValidationResponse>(`${this.baseUrl}/validate`, request);
  }

  submitGuests(request: GuestCheckInSubmissionRequest): Observable<GuestCheckInSubmissionResponse> {
    return this.http.post<GuestCheckInSubmissionResponse>(`${this.baseUrl}/submissions`, request);
  }
}