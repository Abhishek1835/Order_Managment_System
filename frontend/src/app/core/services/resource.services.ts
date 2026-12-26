import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DashboardSummary,
  DeliveryMapResponse,
  DeliverySite,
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

@Injectable({ providedIn: 'root' })
export class DeliveryMapService {
  constructor(private readonly http: HttpClient) {}

  listSites(): Observable<DeliverySite[]> {
    return this.http.get<DeliverySite[]>(`${environment.apiBaseUrl}/delivery-sites`);
  }

  getMapData(filters: {
    status?: string;
    from?: string;
    to?: string;
    supplierId?: number | null;
    state?: string;
    overdueOnly?: boolean;
  } = {}): Observable<DeliveryMapResponse> {
    const params: Record<string, string> = {};
    if (filters.status) params['status'] = filters.status;
    if (filters.from) params['from'] = filters.from;
    if (filters.to) params['to'] = filters.to;
    if (filters.supplierId) params['supplierId'] = String(filters.supplierId);
    if (filters.state) params['state'] = filters.state;
    if (filters.overdueOnly) params['overdueOnly'] = 'true';
    return this.http.get<DeliveryMapResponse>(`${environment.apiBaseUrl}/delivery-map`, { params });
  }
}
