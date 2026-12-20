import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DashboardSummary,
  Product,
  PurchaseOrder,
  PurchaseRequisition,
  Quotation,
  QuotationComparisonResponse,
  Supplier
} from '../models/procurement.models';
import { BaseApiService } from './base-api.service';

@Injectable({ providedIn: 'root' })
export class SupplierService extends BaseApiService<Supplier> {
  constructor(http: HttpClient) {
    super(http, 'suppliers');
  }
}

@Injectable({ providedIn: 'root' })
export class ProductService extends BaseApiService<Product> {
  constructor(http: HttpClient) {
    super(http, 'products');
  }
}

@Injectable({ providedIn: 'root' })
export class RequisitionService extends BaseApiService<PurchaseRequisition> {
  constructor(http: HttpClient) {
    super(http, 'requisitions');
  }

  updateStatus(id: number, status: string): Observable<PurchaseRequisition> {
    return this.http.patch<PurchaseRequisition>(`${this.baseUrl}/${id}/status`, { status });
  }

  getComparison(id: number): Observable<QuotationComparisonResponse> {
    return this.http.get<QuotationComparisonResponse>(`${this.baseUrl}/${id}/comparison`);
  }
}

@Injectable({ providedIn: 'root' })
export class QuotationService extends BaseApiService<Quotation> {
  constructor(http: HttpClient) {
    super(http, 'quotations');
  }

  accept(id: number): Observable<Quotation> {
    return this.http.post<Quotation>(`${this.baseUrl}/${id}/accept`, {});
  }
}

@Injectable({ providedIn: 'root' })
export class PurchaseOrderService extends BaseApiService<PurchaseOrder> {
  constructor(http: HttpClient) {
    super(http, 'purchase-orders');
  }

  updateStatus(id: number, status: string): Observable<PurchaseOrder> {
    return this.http.patch<PurchaseOrder>(`${this.baseUrl}/${id}/status`, { status });
  }
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private readonly http: HttpClient) {}

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${environment.apiBaseUrl}/dashboard/summary`);
  }
}
