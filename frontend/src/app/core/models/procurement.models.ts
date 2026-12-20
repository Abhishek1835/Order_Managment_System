export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ListQuery {
  search?: string;
  status?: string;
  page?: number;
  size?: number;
  sort?: string;
  requisitionId?: number;
  supplierId?: number;
}

export interface FieldErrorItem {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: FieldErrorItem[];
}

export type SupplierStatus = 'ACTIVE' | 'INACTIVE';

export interface Supplier {
  supplierId?: number;
  supplierCode: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  status: SupplierStatus;
  quotationCount?: number;
  purchaseOrderCount?: number;
}

export interface Product {
  productId?: number;
  sku: string;
  productName: string;
  description?: string;
  unit: string;
  standardPrice: number;
  active: boolean;
}

export type RequisitionStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CLOSED' | 'CANCELLED';

export interface PurchaseRequisition {
  requisitionId?: number;
  requestNumber?: string;
  requestDate: string;
  requiredDate: string;
  department: string;
  requestedBy: string;
  status: RequisitionStatus;
  remarks?: string;
  productId?: number | null;
  productName?: string;
  productSku?: string;
  itemDescription: string;
  quantity: number;
  estimatedPrice: number;
  quotationCount?: number;
  purchaseOrderCount?: number;
}

export type QuotationStatus = 'RECEIVED' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';

export interface Quotation {
  quotationId?: number;
  quotationNumber?: string;
  supplierId: number;
  supplierCode?: string;
  supplierName?: string;
  requisitionId: number;
  requestNumber?: string;
  requisitionItem?: string;
  quotationDate: string;
  validityDate: string;
  quotedAmount: number;
  deliveryDays: number;
  status: QuotationStatus;
}

export interface QuotationComparisonItem {
  quotationId: number;
  quotationNumber: string;
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  quotationDate: string;
  validityDate: string;
  quotedAmount: number;
  deliveryDays: number;
  status: QuotationStatus;
  lowestPrice: boolean;
  fastestDelivery: boolean;
}

export interface QuotationComparisonResponse {
  requisitionId: number;
  requestNumber: string;
  itemDescription: string;
  quantity: number;
  estimatedPrice: number;
  requisitionStatus: RequisitionStatus;
  quotations: QuotationComparisonItem[];
}

export type PurchaseOrderStatus = 'DRAFT' | 'ISSUED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED';

export interface PurchaseOrder {
  purchaseOrderId?: number;
  poNumber?: string;
  supplierId: number;
  supplierCode?: string;
  supplierName?: string;
  requisitionId: number;
  requestNumber?: string;
  requisitionItem?: string;
  orderDate: string;
  expectedDeliveryDate: string;
  totalAmount?: number | null;
  status: PurchaseOrderStatus;
  overdue?: boolean;
}

export interface DashboardSummary {
  openRequisitions: number;
  quotationsAwaitingReview: number;
  openPurchaseOrders: number;
  outstandingOrderValue: number;
  delayedOrders: number;
  requisitionStatusCounts: Record<string, number>;
  quotationStatusCounts: Record<string, number>;
  purchaseOrderStatusCounts: Record<string, number>;
  upcomingDeliveries: PurchaseOrder[];
  delayedDeliveries: PurchaseOrder[];
  recentRequisitions: PurchaseRequisition[];
}
