import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ListQuery, PageResponse } from '../models/procurement.models';

export abstract class BaseApiService<T> {
  protected readonly baseUrl: string;

  constructor(protected readonly http: HttpClient, resourcePath: string) {
    this.baseUrl = `${environment.apiBaseUrl}/${resourcePath}`;
  }

  list(query: ListQuery = {}): Observable<PageResponse<T>> {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.status) params = params.set('status', query.status);
    if (query.page !== undefined) params = params.set('page', String(query.page));
    if (query.size !== undefined) params = params.set('size', String(query.size));
    if (query.sort) params = params.set('sort', query.sort);
    if (query.requisitionId !== undefined) params = params.set('requisitionId', String(query.requisitionId));
    if (query.supplierId !== undefined) params = params.set('supplierId', String(query.supplierId));
    return this.http.get<PageResponse<T>>(this.baseUrl, { params });
  }

  getById(id: number): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/${id}`);
  }

  create(payload: T): Observable<T> {
    return this.http.post<T>(this.baseUrl, payload);
  }

  update(id: number, payload: T): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
