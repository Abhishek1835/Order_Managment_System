import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthUser, CreateUserRequest, UpdateUserRequest } from '../models/auth.models';
import { PageResponse } from '../models/procurement.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly baseUrl = `${environment.apiBaseUrl}/users`;

  constructor(private readonly http: HttpClient) {}

  list(search = '', role = '', page = 0, size = 20): Observable<PageResponse<AuthUser>> {
    let params = new HttpParams().set('page', String(page)).set('size', String(size));
    if (search) params = params.set('search', search);
    if (role) params = params.set('role', role);
    return this.http.get<PageResponse<AuthUser>>(this.baseUrl, { params });
  }

  create(payload: CreateUserRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(this.baseUrl, payload);
  }

  update(id: number, payload: UpdateUserRequest): Observable<AuthUser> {
    return this.http.put<AuthUser>(`${this.baseUrl}/${id}`, payload);
  }

  deactivate(id: number): Observable<AuthUser> {
    return this.http.patch<AuthUser>(`${this.baseUrl}/${id}/deactivate`, {});
  }

  activate(id: number): Observable<AuthUser> {
    return this.http.patch<AuthUser>(`${this.baseUrl}/${id}/activate`, {});
  }

  resetPassword(id: number, newPassword: string): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.baseUrl}/${id}/reset-password`, { newPassword });
  }
}
